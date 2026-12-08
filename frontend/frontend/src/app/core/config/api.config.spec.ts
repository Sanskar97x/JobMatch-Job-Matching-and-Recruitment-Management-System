import { vi } from 'vitest';
import { defaultApiBaseUrl, loadRuntimeApiConfig, setRuntimeApiBaseUrl } from './api.config';

describe('API base URL configuration', () => {
  beforeEach(() => {
    localStorage.clear();
    setRuntimeApiBaseUrl(null);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
    setRuntimeApiBaseUrl(null);
  });

  it('prefers the localStorage developer override', () => {
    setRuntimeApiBaseUrl('https://deployed.example/api');
    localStorage.setItem('jobmatch.apiBase', 'https://localhost:5005/api/');
    expect(defaultApiBaseUrl()).toBe('https://localhost:5005/api');
  });

  it('uses the runtime config when there is no override', () => {
    setRuntimeApiBaseUrl('https://deployed.example/api/');
    expect(defaultApiBaseUrl()).toBe('https://deployed.example/api');
  });

  it('falls back to the backend Development URL', () => {
    expect(defaultApiBaseUrl()).toBe('https://localhost:5001/api');
  });

  it('loads config.json before injecting the API base URL', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ apiBaseUrl: 'https://deployed.example/api/' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await loadRuntimeApiConfig();

    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('config.json'), { cache: 'no-store' });
    expect(defaultApiBaseUrl()).toBe('https://deployed.example/api');
  });
});
