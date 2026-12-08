import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { API_BASE_URL, defaultApiBaseUrl, loadRuntimeApiConfig } from './core/config/api.config';
import { authInterceptor, errorInterceptor } from './core/interceptors/api.interceptors';

export const appConfig: ApplicationConfig = {
  providers: [
    provideAppInitializer(loadRuntimeApiConfig),
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
    { provide: API_BASE_URL, useFactory: defaultApiBaseUrl },
  ],
};
