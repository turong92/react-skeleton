import { ForgotScreen, type ForgotScreenProps } from './ForgotScreen'

export type ForgotLoginIdScreenProps = ForgotScreenProps

/** 아이디 찾기 */
export function ForgotLoginIdScreen(props: ForgotLoginIdScreenProps) {
  return (
    <ForgotScreen
      {...props}
      textsOf={(labels) => ({
        title: labels.forgotLoginIdTitle,
        subtitle: labels.forgotLoginIdSubtitle,
        submit: labels.forgotLoginIdSubmit,
        sentBody: labels.forgotLoginIdSentBody,
      })}
    />
  )
}
