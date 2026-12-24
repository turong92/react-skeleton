import { createApiKeysApi } from '@skeleton/auth/api-keys'
import { apiClient } from '../api/client'

/** 내 API 키 호출 - 백엔드 `api-key` 모듈(`skeleton.api-key.http.enabled=true`, 이 앱은 켠다) */
export const apiKeysApi = createApiKeysApi(apiClient)
