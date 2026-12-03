# @idearium/fetch

## v3.0.1

### Added

- Added support for parsing stream responses.

### Changed

- `result` is now only set for JSON and text responses, and any other response leaves its body for you to read.

### Fixed

- Fixed plain-text error responses labelled as JSON being rejected instead of returned as text.

## v3.0.0

### Removed

- Removed isomorphic-fetch.
- Minimum Node.js version is now v18.0.0.

## v2.0.4

### Fixed

- Fixed duplicate content type headers.

## v2.0.2

### Fixed

- Fixed error when no content-type header is returned.

## v2.0.2

### Changed

- Re-release with updated version number.

## v2.0.1

### Changed

- Re-release with updated version number.

## v2.0.0

### Removed

- Removed the `!ok` check. It is now up to the user to handle any errors and `!ok` statuses.

## v1.0.1

- You can now provide fetch parameters to configure the fetch request.

## v1.0.0

- First version of the package.
