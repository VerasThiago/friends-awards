const API_URL = '/api'; // Relative path for monolith
const TOKEN_KEY = 'friends-awards-token';

// The server identifies each participant by the secret token it hands out at
// sign-up. Keep it in this browser and send it with every request.
const getToken = () => localStorage.getItem(TOKEN_KEY);
const setToken = (token) => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
};

const request = async (path, { method = 'GET', body, fallbackError = 'Request failed' } = {}) => {
    const headers = {};
    const token = getToken();
    if (token) headers['X-Auth-Token'] = token;
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    const response = await fetch(`${API_URL}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        const err = new Error(data.error || fallbackError);
        if (data.code) err.code = data.code;
        throw err;
    }
    return data;
};

export const getStatus = async () => {
    const data = await request('/status');
    // The server sends a token when it recognised this device by its address
    // instead (e.g. the browser storage was cleared).
    setToken(data.token);
    return data;
};

export const getResults = () => request('/results');

export const registerUser = async (name, photo) => {
    const user = await request('/register', { method: 'POST', body: { name, photo }, fallbackError: 'Registration failed' });
    setToken(user.token);
    return user;
};

export const startService = (action = null) =>
    request('/start', { method: 'POST', body: action ? { action } : {}, fallbackError: 'Failed to start service' });

export const getCategories = () => request('/categories');

export const addCategory = (name, description) =>
    request('/categories', { method: 'POST', body: { name, description }, fallbackError: 'Failed to add category' });

export const vote = (roundId, votedForId) =>
    request('/vote', { method: 'POST', body: { roundId, votedForId }, fallbackError: 'Vote failed' });

export const revealRound = () =>
    request('/reveal', { method: 'POST', body: {}, fallbackError: 'Reveal failed' });

export const startTieBreaker = () =>
    request('/tie-breaker', { method: 'POST', body: {}, fallbackError: 'Failed to start tie breaker' });

export const nextRound = () =>
    request('/next', { method: 'POST', body: {}, fallbackError: 'Next round failed' });

export const prevRound = () =>
    request('/prev', { method: 'POST', body: {}, fallbackError: 'Previous round failed' });

// ---- Host setup ----

export const setEventDetails = (name, description) =>
    request('/event', { method: 'POST', body: { name, description }, fallbackError: 'Failed to save the event' });

export const removeCategory = (categoryId) =>
    request(`/categories/${encodeURIComponent(categoryId)}/delete`, { method: 'POST', body: {}, fallbackError: 'Failed to remove category' });

export const moveCategory = (categoryId, direction) =>
    request(`/categories/${encodeURIComponent(categoryId)}/move`, { method: 'POST', body: { direction }, fallbackError: 'Failed to move category' });

export const removeParticipant = (participantId) =>
    request(`/participants/${encodeURIComponent(participantId)}/delete`, { method: 'POST', body: {}, fallbackError: 'Failed to remove participant' });

export const newEvent = () =>
    request('/new-event', { method: 'POST', body: {}, fallbackError: 'Failed to start a new event' });

// ---- Retrospective ----

export const getArchives = () => request('/archives');

export const getArchive = (id) => request(`/archives/${encodeURIComponent(id)}`, { fallbackError: 'Archive not found' });
