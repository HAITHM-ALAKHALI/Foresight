import { useLanguage } from '../../i18n/useLanguage.js'
import { FormNotice } from './FormControls.jsx'
import { resolveFeedbackMessage } from './formErrors.js'

/**
 * Renders management feedback through the current language context. Feedback
 * state holds translation keys or raw errors, so switching languages updates a
 * visible notice instead of leaving text in the previous language.
 */
export function FeedbackNotice({ feedback }) {
  const { t } = useLanguage()

  return (
    <FormNotice type={feedback?.type}>
      {resolveFeedbackMessage(feedback, t)}
    </FormNotice>
  )
}
