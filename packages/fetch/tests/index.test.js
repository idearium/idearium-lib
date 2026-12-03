'use strict';

const express = require('express');

const fetchApi = require('../');

const headers = { 'content-type': 'application/json' };

let app;
let server;
let testBaseUrl;

beforeAll((done) => {
    app = express();

    server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();

        testBaseUrl = `http://127.0.0.1:${port}`;
        done();
    });
});

afterEach(() => {
    jest.restoreAllMocks();
});

afterAll((done) => {
    server.close(() => done());
});

it('is a function', () => {
    expect(typeof fetchApi).toBe('function');
});

it('returns a tuple for successful requests', async () => {
    expect.assertions(1);

    const testPath = '/tuple-success';

    app.get(testPath, (req, res) => {
        res.type('application/json').send({ pass: true });
    });

    await expect(fetchApi(`${testBaseUrl}${testPath}`)).resolves.toMatchObject({
        ok: true,
        result: { pass: true },
        status: 200,
    });
});

it('returns a tuple for error requests', async () => {
    expect.assertions(1);

    const testPath = '/tuple-failed';

    app.get(testPath, (req, res) => {
        res.status(400).type('application/json').send({ pass: false });
    });

    await expect(fetchApi(`${testBaseUrl}${testPath}`)).resolves.toMatchObject({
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
        res.status(403).type('application/json').send(body);
    });

    await expect(fetchApi(`${testBaseUrl}${testPath}`)).resolves.toMatchObject({
        ok: false,
        result: body,
        status: 403,
    });
});

it('returns an error body holding bytes that are not UTF-8 as text', async () => {
    expect.assertions(1);

    const testPath = '/error-body-not-utf8';

    app.get(testPath, (req, res) => {
        res.status(403)
            .type('application/json')
            .send(
                Buffer.from([0x64, 0x65, 0x6e, 0x69, 0x65, 0x64, 0x2e, 0xe9]),
            );
    });

    await expect(fetchApi(`${testBaseUrl}${testPath}`)).resolves.toMatchObject({
        ok: false,
        result: 'denied.\ufffd',
        status: 403,
    });
});

it('rejects a successful body labelled as JSON that is not JSON', async () => {
    expect.assertions(1);

    const testPath = '/success-body-not-json';

    app.get(testPath, (req, res) => {
        res.type('application/json').send(
            'You do not have permission to delete contacts.',
        );
    });

    await expect(fetchApi(`${testBaseUrl}${testPath}`)).rejects.toThrow(
        SyntaxError,
    );
});

it('rejects a successful response labelled as JSON with an empty body', async () => {
    expect.assertions(1);

    const testPath = '/success-body-empty';

    app.get(testPath, (req, res) => {
        res.type('application/json').send('');
    });

    await expect(fetchApi(`${testBaseUrl}${testPath}`)).rejects.toThrow(
        SyntaxError,
    );
});

it('result contains the main response properties', async () => {
    expect.assertions(6);

    const testPath = '/main-response-properties';

    app.get(testPath, (req, res) => {
        res.type('application/json').send({});
    });

    const response = await fetchApi(`${testBaseUrl}${testPath}`);

    // https://developer.mozilla.org/en-US/docs/Web/API/Response#properties
    expect(response).toHaveProperty('headers');
    expect(response).toHaveProperty('ok');
    expect(response).toHaveProperty('redirected');
    expect(response).toHaveProperty('status');
    expect(response).toHaveProperty('statusText');
    expect(response).toHaveProperty('url');
});

it('can handle multiple chunks', async () => {
    expect.assertions(1);

    const encoder = new TextEncoder();
    const chunks = [
        encoder.encode('[{"pass":true},{"note":"caf'),
        new Uint8Array([0xc3]),
        new Uint8Array([0xa9]),
        encoder.encode('"}]'),
    ];
    const stream = new ReadableStream({
        start(controller) {
            chunks.forEach((chunk) => controller.enqueue(chunk));
            controller.close();
        },
    });

    jest.spyOn(global, 'fetch').mockResolvedValue(
        new Response(stream, {
            headers: { 'content-type': 'application/json' },
        }),
    );

    await expect(fetchApi(`${testBaseUrl}/chunks`)).resolves.toMatchObject({
        result: [{ pass: true }, { note: 'caf\u00e9' }],
    });
});

it('automatically sets the content-type header', async () => {
    expect.assertions(1);

    const fetchSpy = jest.spyOn(global, 'fetch');
    const testPath = '/automatic-content-type-header';
    const testUrl = `${testBaseUrl}${testPath}`;

    app.get(testPath, (req, res) => {
        res.end();
    });

    await fetchApi(testUrl);

    expect(fetchSpy).toHaveBeenCalledWith(testUrl, {
        headers,
    });
});

it('allows POST requests', async () => {
    expect.assertions(1);

    const fetchSpy = jest.spyOn(global, 'fetch');
    const testPath = '/post-requests';
    const testUrl = `${testBaseUrl}${testPath}`;

    app.post(testPath, (req, res) => {
        res.end();
    });

    await fetchApi(testUrl, { method: 'POST' });

    expect(fetchSpy).toHaveBeenCalledWith(testUrl, {
        headers,
        method: 'POST',
    });
});

it('allows fetch parameters', async () => {
    expect.assertions(1);

    const fetchSpy = jest.spyOn(global, 'fetch');
    const testPath = '/fetch-parameters';
    const testUrl = `${testBaseUrl}${testPath}`;
    const credentials = 'same-origin';

    app.get(testPath, (req, res) => {
        res.end();
    });

    await fetchApi(testUrl, { credentials });

    expect(fetchSpy).toHaveBeenCalledWith(testUrl, {
        credentials,
        headers,
    });
});

it('allows multiple fetch parameters', async () => {
    expect.assertions(1);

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
        res.end();
    });

    await fetchApi(testUrl, { cache, credentials });

    expect(fetchSpy).toHaveBeenCalledWith(testUrl, opts);
});

it('does not fail if no content header is returned', async () => {
    expect.assertions(1);

    const testPath = '/no-content-header';

    app.get(testPath, (req, res) => {
        res.status(400).end();
    });

    await expect(fetchApi(`${testBaseUrl}${testPath}`)).resolves.toMatchObject({
        ok: false,
        status: 400,
    });
});

it('does not duplicate the content type header', async () => {
    expect.assertions(2);

    const fetchSpy = jest.spyOn(global, 'fetch');
    const testPath = '/no-duplicate-content-type-header';
    const testUrl = `${testBaseUrl}${testPath}`;

    app.get(testPath, (req, res) => {
        res.end();
    });

    await fetchApi(testUrl, {
        headers: { 'Content-Type': 'application/json' },
    });

    expect(fetchSpy).toHaveBeenCalledWith(testUrl, {
        headers: { 'content-type': 'application/json' },
    });
    expect(fetchSpy).not.toHaveBeenCalledWith(testUrl, {
        headers: { 'Content-Type': 'application/json' },
    });
});

it('only parses supported content-types', async () => {
    expect.assertions(2);

    const testPathTest = '/supported-content-types-test';
    const testPathJson = '/supported-content-types-json';

    app.get(testPathTest, (req, res) => {
        res.type('application/test').send({ pass: true });
    });
    app.get(testPathJson, (req, res) => {
        res.type('application/json').send({ pass: true });
    });

    const response = await fetchApi(`${testBaseUrl}${testPathTest}`);

    expect(response).not.toHaveProperty('result');
    await response.body.cancel();

    await expect(
        fetchApi(`${testBaseUrl}${testPathJson}`),
    ).resolves.toHaveProperty('result', { pass: true });
});
