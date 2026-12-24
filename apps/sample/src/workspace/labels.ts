import {
  defaultWorkspaceLabels,
  koWorkspaceLabels,
  type WorkspaceLabels,
} from '@skeleton/workspace'

/** 패키지 사전을 화면 언어에 맞게 고른다 */
export const workspaceLabelsFor = (language: 'ko' | 'en'): WorkspaceLabels =>
  language === 'ko' ? koWorkspaceLabels : defaultWorkspaceLabels
