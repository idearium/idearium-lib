---
id: fetch
title: '@idearium/fetch'
---

Idearium fetch wrapper.

## Installation

```shell
$ npm install -E @idearium/fetch
```

### Beta installation

If you need to install a beta version, you can:

```shell
$ npm install -E @idearium/fetch@beta
```

## Usage

To use `@idearium/fetch`, simply require it at the top of your file.

It is simply a fetch wrapper that puts the response body on a property `result`.

The body is read when the response has a JSON (`application/json`) or text (`text/*`) content type. JSON is parsed, text is kept as a string, and an error response whose body is not valid JSON is returned as the text it holds. Any other content type, a response without a content type, or a response without a body gets no `result`: when there is a body, read it yourself from `response.body`, and read or cancel it so the connection is released.

```js
const { ...response, result } = await fetch('...', { fetchOpts });
```
