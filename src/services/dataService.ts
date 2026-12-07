import { ApiRepository } from './apiRepository';
import { LocalStorageRepository } from './localStorageRepository';
import { IDataRepository } from './repository';

const configuredSource =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env.VITE_DATA_SOURCE
    : 'local';

export function createDataService(): IDataRepository {
  if (configuredSource === 'api') {
    return new ApiRepository();
  }
  return new LocalStorageRepository();
}

export const dataService: IDataRepository = createDataService();
