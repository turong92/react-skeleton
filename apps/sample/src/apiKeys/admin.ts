import { createAdminApiKeysApi } from '@skeleton/auth/admin'
import { apiClient } from '../api/client'

/** 운영자 API 키 호출 - 백엔드 `skeleton.api-key.admin.enabled=true`(이 앱은 켠다) + `api-key.read` / `api-key.revoke`. 운영자 화면만 부른다 */
export const adminApiKeysApi = createAdminApiKeysApi(apiClient)
