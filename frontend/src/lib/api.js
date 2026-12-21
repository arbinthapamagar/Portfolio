import axios from 'axios';

// vite proxies /api -> http://localhost:8000 in dev (see vite.config.js)
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || '/api/v1',
    withCredentials: true,
});

const TOKEN_KEY = 'portfolio_access_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// the backend sets secure cookies, which browsers drop on http://localhost,
// so we also carry the access token in the Authorization header
api.interceptors.request.use((config) => {
    const token = getToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;
        if (status === 401 && window.location.pathname.startsWith('/admin')) {
            clearToken();
            if (window.location.pathname !== '/admin/login') {
                window.location.href = '/admin/login';
            }
        }
        return Promise.reject(error);
    }
);

// every controller wraps its payload in apiResponse -> { data: { ... } }
export const unwrap = (response) => response?.data?.data;

export const apiMessage = (error, fallback = 'Something went wrong') =>
    error?.response?.data?.message?.trim() || error?.message || fallback;

/* ---------------- static mode ----------------
   `npm run build:static` sets VITE_STATIC=true: the site then reads the JSON
   files that `npm run export:data` wrote into public/data/ instead of calling
   the API, so it can be hosted anywhere (GitHub Pages) with no server. */
export const IS_STATIC = import.meta.env.VITE_STATIC === 'true';
const BASE = import.meta.env.BASE_URL || '/';

// files under public/ are stored as "/projects/x.jpg"; under a sub-path
// (username.github.io/Portfolio/) they need that prefix
const withBase = (value) => {
    if (typeof value === 'string') {
        return /^\/(projects|logos)\//.test(value) ? BASE + value.slice(1) : value;
    }
    if (Array.isArray(value)) return value.map(withBase);
    if (value && typeof value === 'object') {
        return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withBase(v)]));
    }
    return value;
};

const staticCache = {};
const readStatic = (name) => {
    staticCache[name] ??= fetch(`${BASE}data/${name}.json`)
        .then((r) => {
            if (!r.ok) throw new Error(`Missing data/${name}.json`);
            return r.json();
        })
        .then(withBase);
    return staticCache[name];
};

const byId = (list, id) => {
    const item = list.find((entry) => entry._id === id);
    if (!item) {
        const error = new Error('Not found');
        error.response = { status: 404 };
        throw error;
    }
    return item;
};

const staticApi = {
    hero: () => readStatic('hero'),
    about: () => readStatic('about'),
    footer: () => readStatic('footer'),
    services: () => readStatic('services'),
    clients: () => readStatic('clients'),
    projects: () => readStatic('projects'),
    project: (id) => readStatic('projects').then((list) => byId(list, id)),
    experience: () => readStatic('experience'),
    experienceItem: (id) => readStatic('experience').then((list) => byId(list, id)),
    education: () => readStatic('education'),
    testimonials: () => readStatic('testimonials'),
    headings: () => readStatic('headings'),
    // no server to receive it: hand the message to the visitor's mail app
    sendContact: async ({ name = '', email = '', subject = '', message = '' }) => {
        const footer = await readStatic('footer');
        if (!footer?.email) throw new Error('No contact email is set');
        const body = `${message}\n\n— ${name}${email ? ` <${email}>` : ''}`;
        window.location.href = `mailto:${footer.email}?subject=${encodeURIComponent(
            subject || 'Hello from your portfolio'
        )}&body=${encodeURIComponent(body)}`;
        return {};
    },
};

/* ---------------- public reads ---------------- */
const liveApi = {
    hero: () => api.get('/hero/getHero').then(unwrap),
    about: () => api.get('/about/getAbout').then(unwrap),
    footer: () => api.get('/footer/getFooter').then(unwrap),
    services: () => api.get('/service/getService').then((r) => unwrap(r)?.services ?? []),
    clients: () => api.get('/client/getClient').then((r) => unwrap(r)?.clients ?? []),
    projects: () => api.get('/project/getProject?limit=0').then((r) => unwrap(r)?.projects ?? []),
    project: (id) => api.get(`/project/getProject/${id}`).then(unwrap),
    experience: () =>
        api.get('/experience/getExperience?limit=0').then((r) => unwrap(r)?.experience ?? []),
    experienceItem: (id) => api.get(`/experience/getExperience/${id}`).then(unwrap),
    education: () => api.get('/education/getEducation').then((r) => unwrap(r)?.education ?? []),
    testimonials: () =>
        api.get('/testimonial/getTestimonial?limit=0').then((r) => unwrap(r)?.testimonials ?? []),
    headings: () => api.get('/sectionHeading/getSectionHeading').then((r) => unwrap(r)?.headings ?? {}),
    sendContact: (payload) => api.post('/contact/contact-us', payload).then(unwrap),
};

export const publicApi = IS_STATIC ? staticApi : liveApi;

/* ---------------- admin ---------------- */
export const adminApi = {
    login: (payload) => api.post('/admin/login', payload).then(unwrap),
    logout: () => api.post('/admin/logout').then(unwrap),
    avatar: () => api.get('/admin/getAvatar').then(unwrap),

    messages: (page = 1) =>
        api.get(`/contact/getContactMessage?page=${page}`).then(unwrap),
    deleteMessage: (id) => api.delete(`/contact/deleteContact/${id}`).then(unwrap),

    saveHero: (formData) => api.post('/hero/hero', formData).then(unwrap),
    saveAbout: (formData) => api.post('/about/about', formData).then(unwrap),
    uploadResume: (formData) => api.post('/about/resume', formData).then(unwrap),
    saveFooter: (payload) => api.post('/footer/footer', payload).then(unwrap),
    saveHeading: (payload) => api.post('/sectionHeading/sectionHeading', payload).then(unwrap),
    deleteHeading: (section) =>
        api.delete(`/sectionHeading/sectionHeadingDelete/${section}`).then(unwrap),

    createProject: (formData) => api.post('/project/project', formData).then(unwrap),
    updateProject: (id, formData) => api.patch(`/project/projectEdit/${id}`, formData).then(unwrap),
    deleteProject: (id) => api.delete(`/project/projectDelete/${id}`).then(unwrap),

    createExperience: (formData) => api.post('/experience/experience', formData).then(unwrap),
    updateExperience: (id, formData) =>
        api.patch(`/experience/experienceEdit/${id}`, formData).then(unwrap),
    deleteExperience: (id) => api.delete(`/experience/experienceDelete/${id}`).then(unwrap),

    createTestimonial: (formData) => api.post('/testimonial/testimonial', formData).then(unwrap),
    updateTestimonial: (id, formData) =>
        api.patch(`/testimonial/testimonialEdit/${id}`, formData).then(unwrap),
    deleteTestimonial: (id) => api.delete(`/testimonial/testimonialDelete/${id}`).then(unwrap),

    createEducation: (payload) => api.post('/education/education', payload).then(unwrap),
    updateEducation: (id, payload) =>
        api.patch(`/education/educationEdit/${id}`, payload).then(unwrap),
    deleteEducation: (id) => api.delete(`/education/educationDelete/${id}`).then(unwrap),

    createService: (payload) => api.post('/service/service', payload).then(unwrap),
    updateService: (id, payload) => api.patch(`/service/serviceEdit/${id}`, payload).then(unwrap),
    deleteService: (id) => api.delete(`/service/serviceDelete/${id}`).then(unwrap),

    createClient: (formData) => api.post('/client/client', formData).then(unwrap),
    updateClient: (id, formData) => api.patch(`/client/clientEdit/${id}`, formData).then(unwrap),
    deleteClient: (id) => api.delete(`/client/clientDelete/${id}`).then(unwrap),
};

export default api;
