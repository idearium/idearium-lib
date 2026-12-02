'use strict';

const express = require('express');

const fetchApi = require('../');

const testBaseUrl = 'http://localhost:8888';
const headers = { 'content-type': 'application/json' };

let app;
let server;

beforeAll((done) => {
    app = express();

    server = app.listen(8888, () => done());
});

afterEach(() => {
    jest.restoreAllMocks();
});

afterAll((done) => {
    server.close(() => done());
});

function generateResponse(req, res, { body, status = 200, type } = {}) {
    res.status(status);

    if (type) {
        res.type(type);
    }

    if (req.query.stream !== 'true') {
        return res.send(body);
    }

    if (body && Array.isArray(body)) {
        res.write('[');
        body.forEach((chunk, index) => {
            res.write(JSON.stringify(chunk));
            if (index < body.length - 1) {
                res.write(',');
            }
        });
        res.write(']');
    }

    if (body && !Array.isArray(body)) {
        res.write(JSON.stringify(body));
    }

    return res.end();
}

it('is a function', () => {
    expect(typeof fetchApi).toBe('function');
});

it('returns a tuple for successful requests', async () => {
    expect.assertions(2);

    const testPath = '/tuple-success';

    app.get(testPath, (req, res) => {
        generateResponse(req, res, {
            body: { pass: true },
            type: 'application/json',
        });
    });

    await expect(fetchApi(`${testBaseUrl}${testPath}`)).resolves.toMatchObject({
        ok: true,
        result: { pass: true },
        status: 200,
    });
    await expect(
        fetchApi(`${testBaseUrl}${testPath}?stream=true`),
    ).resolves.toMatchObject({
        ok: true,
        result: { pass: true },
        status: 200,
    });
});

it('returns a tuple for error requests', async () => {
    expect.assertions(2);

    const testPath = '/tuple-failed';

    app.get(testPath, (req, res) => {
        generateResponse(req, res, {
            body: { pass: false },
            status: 400,
            type: 'application/json',
        });
    });

    await expect(fetchApi(`${testBaseUrl}${testPath}`)).resolves.toMatchObject({
        ok: false,
        result: { pass: false },
        status: 400,
    });
    await expect(
        fetchApi(`${testBaseUrl}${testPath}?stream=true`),
    ).resolves.toMatchObject({
        ok: false,
        result: { pass: false },
        status: 400,
    });
});

it('returns an error body labelled as JSON but holding a sentence as text', async () => {
    expect.assertions(1);

    const testPath = '/error-body-not-json';
    const body = 'You do not have permission to delete contacts.';

    app.get(testPath, (req, res) => {
        generateResponse(req, res, {
            body,
            status: 403,
            type: 'application/json',
        });
    });

    await expect(fetchApi(`${testBaseUrl}${testPath}`)).resolves.toMatchObject({
        ok: false,
        result: body,
        status: 403,
    });
});

it('rejects a successful body labelled as JSON that is not JSON', async () => {
    expect.assertions(1);

    const testPath = '/success-body-not-json';

    app.get(testPath, (req, res) => {
        generateResponse(req, res, {
            body: 'You do not have permission to delete contacts.',
            status: 200,
            type: 'application/json',
        });
    });

    await expect(fetchApi(`${testBaseUrl}${testPath}`)).rejects.toThrow(
        SyntaxError,
    );
});

it('result contains the main response properties', async () => {
    expect.assertions(12);

    const testPath = '/main-response-properties';

    app.get(testPath, (req, res) => {
        generateResponse(req, res, { type: 'application/json' });
    });

    const response = await fetchApi(`${testBaseUrl}${testPath}`);

    // https://developer.mozilla.org/en-US/docs/Web/API/Response#properties
    expect(response).toHaveProperty('headers');
    expect(response).toHaveProperty('ok');
    expect(response).toHaveProperty('redirected');
    expect(response).toHaveProperty('status');
    expect(response).toHaveProperty('statusText');
    expect(response).toHaveProperty('url');

    const streamResponse = await fetchApi(
        `${testBaseUrl}${testPath}?stream=true`,
    );

    // https://developer.mozilla.org/en-US/docs/Web/API/Response#properties
    expect(streamResponse).toHaveProperty('headers');
    expect(streamResponse).toHaveProperty('ok');
    expect(streamResponse).toHaveProperty('redirected');
    expect(streamResponse).toHaveProperty('status');
    expect(streamResponse).toHaveProperty('statusText');
    expect(streamResponse).toHaveProperty('url');
});

it('automatically sets the content-type header', async () => {
    expect.assertions(2);

    const fetchSpy = jest.spyOn(global, 'fetch');
    const testPath = '/automatic-content-type-header';
    const testUrl = `${testBaseUrl}${testPath}`;

    app.get(testPath, (req, res) => {
        generateResponse(req, res, {});
    });

    await fetchApi(testUrl);

    expect(fetchSpy).toHaveBeenCalledWith(testUrl, {
        headers,
    });

    jest.restoreAllMocks();

    await fetchApi(`${testUrl}?stream=true`);

    expect(fetchSpy).toHaveBeenCalledWith(testUrl, {
        headers,
    });
});

it('allows POST requests', async () => {
    expect.assertions(2);

    const fetchSpy = jest.spyOn(global, 'fetch');
    const testPath = '/post-requests';
    const testUrl = `${testBaseUrl}${testPath}`;

    app.post(testPath, (req, res) => {
        generateResponse(req, res, {});
    });

    await fetchApi(testUrl, { method: 'POST' });

    expect(fetchSpy).toHaveBeenCalledWith(testUrl, {
        headers,
        method: 'POST',
    });

    jest.restoreAllMocks();

    await fetchApi(`${testUrl}?stream=true`, { method: 'POST' });

    expect(fetchSpy).toHaveBeenCalledWith(testUrl, {
        headers,
        method: 'POST',
    });
});

it('allows fetch parameters', async () => {
    expect.assertions(2);

    const fetchSpy = jest.spyOn(global, 'fetch');
    const testPath = '/fetch-parameters';
    const testUrl = `${testBaseUrl}${testPath}`;
    const credentials = 'same-origin';

    app.get(testPath, (req, res) => {
        generateResponse(req, res, {});
    });

    await fetchApi(testUrl, { credentials });

    expect(fetchSpy).toHaveBeenCalledWith(testUrl, {
        credentials,
        headers,
    });

    jest.restoreAllMocks();

    await fetchApi(`${testUrl}?stream=true`, { credentials });

    expect(fetchSpy).toHaveBeenCalledWith(testUrl, {
        credentials,
        headers,
    });
});

it('allows multiple fetch parameters', async () => {
    expect.assertions(2);

    const fetchSpy = jest.spyOn(global, 'fetch');
    const testPath = '/multiple-fetch-parameters';
    const testUrl = `${testBaseUrl}${testPath}`;
    const cache = 'no-store';
    const credentials = 'same-origin';
    const opts = {
        cache,
        credentials,
        headers,
    };

    app.get(testPath, (req, res) => {
        generateResponse(req, res, {});
    });

    await fetchApi(testUrl, { cache, credentials });

    expect(fetchSpy).toHaveBeenCalledWith(testUrl, opts);

    jest.restoreAllMocks();

    await fetchApi(`${testUrl}?stream=true`, { cache, credentials });

    expect(fetchSpy).toHaveBeenCalledWith(testUrl, opts);
});

it('does not fail if no content header is returned', async () => {
    expect.assertions(2);

    const testPath = '/no-content-header';

    app.get(testPath, (req, res) => {
        generateResponse(req, res, { status: 400 });
    });

    await expect(fetchApi(`${testBaseUrl}${testPath}`)).resolves.toMatchObject({
        ok: false,
        status: 400,
    });

    await expect(
        fetchApi(`${testBaseUrl}${testPath}?stream=true`),
    ).resolves.toMatchObject({
        ok: false,
        status: 400,
    });
});

it('does not duplicate the content type header', async () => {
    expect.assertions(4);

    const fetchSpy = jest.spyOn(global, 'fetch');
    const testPath = '/no-duplicate-content-header';
    const testUrl = `${testBaseUrl}${testPath}`;

    app.get(testPath, (req, res) => {
        generateResponse(req, res, {});
    });

    await fetchApi(testUrl, {
        headers: { 'Content-Type': 'application/json' },
    });

    await expect(fetchSpy).toHaveBeenCalledWith(testUrl, {
        headers: { 'content-type': 'application/json' },
    });

    await expect(fetchSpy).not.toHaveBeenCalledWith(testUrl, {
        headers: { 'Content-Type': 'application/json' },
    });

    jest.restoreAllMocks();

    await fetchApi(`${testUrl}?stream=true`, {
        headers: { 'Content-Type': 'application/json' },
    });

    await expect(fetchSpy).toHaveBeenCalledWith(testUrl, {
        headers: { 'content-type': 'application/json' },
    });

    await expect(fetchSpy).not.toHaveBeenCalledWith(testUrl, {
        headers: { 'Content-Type': 'application/json' },
    });
});

it('can handle multiple chunks', async () => {
    expect.assertions(1);

    const testPath = '/multiple-chunks';

    app.get(testPath, (req, res) => {
        generateResponse(req, res, {
            body: [{ pass1: true }, { pass2: false }, { pass3: true }],
            type: 'application/json',
        });
    });

    await expect(
        fetchApi(`${testBaseUrl}${testPath}?stream=true`),
    ).resolves.toMatchObject({
        ok: true,
        result: [{ pass1: true }, { pass2: false }, { pass3: true }],
        status: 200,
    });
});

it('only parses supported content-types', async () => {
    expect.assertions(2);

    const testPathTest = '/supported-content-types-test';
    const testPathJson = '/supported-content-types-json';

    app.get(testPathTest, (req, res) => {
        generateResponse(req, res, {
            body: { pass: true },
            type: 'application/test',
        });
    });
    app.get(testPathJson, (req, res) => {
        generateResponse(req, res, {
            body: { pass: true },
            type: 'application/json',
        });
    });

    await expect(
        fetchApi(`${testBaseUrl}${testPathTest}`),
    ).resolves.not.toHaveProperty('result');

    await expect(
        fetchApi(`${testBaseUrl}${testPathJson}`),
    ).resolves.toHaveProperty('result', { pass: true });
});
