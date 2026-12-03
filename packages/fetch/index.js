'use strict';

const parseJsonOrText = ({ body }) => {
    try {
        return JSON.parse(body);
    } catch {
        return body;
    }
};

const parseBody = async ({ isJson, response }) => {
    const decoder = new TextDecoderStream('utf-8');
    let body = '';

    for await (const chunk of response.body.pipeThrough(decoder)) {
        body += chunk;
    }

    if (!isJson) {
        return body;
    }

    // An API may label a plain-sentence error body as JSON. It is read as text
    // so the sentence reaches the caller; a successful response that is not
    // JSON is a broken reply and still fails.
    if (!response.ok) {
        return parseJsonOrText({ body });
    }

    return JSON.parse(body);
};

const parseResponse = async ({ response }) => {
    const contentType = response.headers.get('Content-Type');
    const isJson = /^application\/json/i.test(contentType);
    const isText = /^text\//i.test(contentType);

    if (!(isJson || isText) || !response.body) {
        return response;
    }

    response.result = await parseBody({ isJson, response });

    return response;
};

const fetchApi = async (url, fetchOptions = {}) => {
    const headers = {};

    if (fetchOptions?.headers) {
        Object.keys(fetchOptions.headers).forEach(
            (key) => (headers[key.toLowerCase()] = fetchOptions.headers[key]),
        );
    }

    if (!headers['content-type']) {
        headers['content-type'] = 'application/json';
    }

    fetchOptions.headers = headers;

    const response = await fetch(url, fetchOptions);

    return await parseResponse({ response });
};

module.exports = fetchApi;
