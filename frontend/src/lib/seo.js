import { useEffect } from 'react';

const NAME = 'Arbeen Thapa Magar';

const setMeta = (selector, attr, value) => {
    const el = document.head.querySelector(selector);
    if (el && value) el.setAttribute(attr, value);
};

// keeps the tab title, description and canonical link in step with the page
// when moving around inside the app (scripts/seo.mjs sets them for first load)
export function usePageMeta(title, description) {
    useEffect(() => {
        if (!title) return;
        const full = title === NAME ? `${NAME} — Software Developer in Kathmandu, Nepal` : `${title} — ${NAME}`;
        const desc = description ? String(description).replace(/\s+/g, ' ').trim().slice(0, 158) : '';
        const url = window.location.origin + window.location.pathname;

        document.title = full;
        setMeta('meta[name="description"]', 'content', desc);
        setMeta('meta[property="og:title"]', 'content', full);
        setMeta('meta[property="og:description"]', 'content', desc);
        setMeta('meta[property="og:url"]', 'content', url);
        setMeta('link[rel="canonical"]', 'href', url);
    }, [title, description]);
}
