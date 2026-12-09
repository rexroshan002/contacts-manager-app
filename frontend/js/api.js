/**
 * Contacts API Client
 * Orchestrates communication with the Express backend.
 */

// Uses same-origin relative path for universal compatibility across local, dev, and production previews
const API_BASE_URL = '';

class ContactsAPI {
    /**
     * @param {string} baseUrl - The root URL of the API server
     */
    constructor(baseUrl = '') {
        this.baseUrl = baseUrl;
    }

    /**
     * Checks if the API is configured and available.
     */
    apiAvailable() {
        return true;
    }

    /**
     * Standardized internal fetch wrapper for error handling.
     * Matches the JSON response structure of the Express server.
     */
    async #fetchJSON(endpoint, options = {}) {
        const url = `${this.baseUrl}${endpoint}`;
        const defaultHeaders = { 'Content-Type': 'application/json' };

        try {
            const response = await fetch(url, {
                ...options,
                headers: { ...defaultHeaders, ...options.headers }
            });

            // Handle the 204 No Content response from DELETE route
            if (response.status === 204) return true;

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(data.error || data.message || `Server returned error (${response.status})`);
            }

            return data;
        } catch (error) {
            console.error(`[API Error] ${options.method || 'GET'} ${endpoint}:`, error.message);
            throw error;
        }
    }

    /**
     * GET /contacts
     */
    async getAllContacts() {
        return this.#fetchJSON('/contacts');
    }

    /**
     * POST /contacts
     */
    async createContact(contact) {
        return this.#fetchJSON('/contacts', {
            method: 'POST',
            body: JSON.stringify(contact)
        });
    }

    /**
     * PUT /contacts/:id
     */
    async updateContact(id, contact) {
        return this.#fetchJSON(`/contacts/${id}`, {
            method: 'PUT',
            body: JSON.stringify(contact)
        });
    }

    /**
     * DELETE /contacts/:id
     */
    async deleteContact(id) {
        return this.#fetchJSON(`/contacts/${id}`, {
            method: 'DELETE'
        });
    }
}

// Export a single instance for use across the application
const api = new ContactsAPI(API_BASE_URL);