import {
  createWorkspaceAdminApi,
  defaultWorkspaceAdminLabels,
  koWorkspaceAdminLabels,
  type WorkspaceAdminLabels,
} from '@skeleton/workspace/admin'
import { workspaceClient } from '../api/client'

/** 운영 호출 — 팀 헤더 없는 클라이언트(`api/client.ts`). 운영자 화면만 부른다 */
export const workspaceAdminApi = createWorkspaceAdminApi(workspaceClient)

export const workspaceAdminLabelsFor = (language: 'ko' | 'en'): WorkspaceAdminLabels =>
  language === 'ko' ? koWorkspaceAdminLabels : defaultWorkspaceAdminLabels
