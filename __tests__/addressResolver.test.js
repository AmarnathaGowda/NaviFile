import {
  ADDRESS_MODES,
  isLocalAddress,
  resolveAddress,
} from '../src/utils/addressResolver';

describe('resolveAddress', () => {
  test('keeps explicit http/https URLs in web mode', () => {
    expect(resolveAddress('https://example.com/docs')).toEqual({
      mode: ADDRESS_MODES.WEB,
      url: 'https://example.com/docs',
      display: 'https://example.com/docs',
    });
    expect(resolveAddress('http://localhost:8081').mode).toBe(ADDRESS_MODES.WEB);
  });

  test('upgrades bare domains to https', () => {
    expect(resolveAddress('example.com').url).toBe('https://example.com');
    expect(resolveAddress('sub.example.co.uk:8080/path').url).toBe(
      'https://sub.example.co.uk:8080/path',
    );
  });

  test('falls back to search for plain text', () => {
    const target = resolveAddress('react native carplay');
    expect(target.mode).toBe(ADDRESS_MODES.WEB);
    expect(target.url).toBe('https://duckduckgo.com/?q=react%20native%20carplay');
  });

  test('resolves file:// URIs to file mode', () => {
    expect(resolveAddress('file:///storage/emulated/0/Download')).toEqual({
      mode: ADDRESS_MODES.FILE,
      path: '/storage/emulated/0/Download',
      display: 'file:///storage/emulated/0/Download',
    });
  });

  test('resolves the custom navifile:// scheme to file mode', () => {
    expect(resolveAddress('navifile:///Download').path).toBe('/Download');
    expect(resolveAddress('navifile://Music/Albums').path).toBe('/Music/Albums');
  });

  test('treats raw absolute paths as file mode', () => {
    expect(resolveAddress('/storage/emulated/0').mode).toBe(ADDRESS_MODES.FILE);
  });

  test('decodes percent-encoded paths', () => {
    expect(resolveAddress('file:///My%20Music/Road%20Trips').path).toBe(
      '/My Music/Road Trips',
    );
  });

  test('normalizes duplicate and trailing slashes', () => {
    expect(resolveAddress('file:///storage//emulated/0/').path).toBe(
      '/storage/emulated/0',
    );
    expect(resolveAddress('file:///').path).toBe('/');
  });

  test('returns null for empty input', () => {
    expect(resolveAddress('')).toBeNull();
    expect(resolveAddress('   ')).toBeNull();
  });
});

describe('home address', () => {
  test('navifile://home resolves to home mode', () => {
    expect(resolveAddress('navifile://home')).toEqual({
      mode: ADDRESS_MODES.HOME,
      display: 'navifile://home',
    });
    expect(resolveAddress('NaviFile://Home/').mode).toBe(ADDRESS_MODES.HOME);
  });

  test('other navifile:// paths still resolve to file mode', () => {
    expect(resolveAddress('navifile://Music').mode).toBe(ADDRESS_MODES.FILE);
    expect(resolveAddress('navifile://home/sub').mode).toBe(ADDRESS_MODES.FILE);
  });
});

describe('isLocalAddress', () => {
  test('matches file:// and navifile:// schemes only', () => {
    expect(isLocalAddress('file:///storage/emulated/0')).toBe(true);
    expect(isLocalAddress('navifile://Music')).toBe(true);
    expect(isLocalAddress('https://example.com')).toBe(false);
    expect(isLocalAddress('mailto:someone@example.com')).toBe(false);
    expect(isLocalAddress('')).toBe(false);
    expect(isLocalAddress(undefined)).toBe(false);
  });
});
