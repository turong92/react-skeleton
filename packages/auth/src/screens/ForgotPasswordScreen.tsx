import { ForgotScreen, type ForgotScreenProps } from './ForgotScreen'

export type ForgotPasswordScreenProps = ForgotScreenProps

/** 비밀번호 찾기 */
export function ForgotPasswordScreen(props: ForgotPasswordScreenProps) {
  return (
    <ForgotScreen
      {...props}
      textsOf={(labels) => ({
        title: labels.forgotTitle,
        subtitle: labels.forgotSubtitle,
        submit: labels.forgotSubmit,
        sentBody: labels.forgotSentBody,
      })}
    />
  )
}
