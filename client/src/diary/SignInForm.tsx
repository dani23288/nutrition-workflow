import { ownerLimit, passwordLimit } from '../../../shared/diary/diary.consts';
import type { SignInProps } from './diary.types';

export function SignInForm({ signIn }: SignInProps) {
  return (
    <form className="diary-controls" onSubmit={event => {
      event.preventDefault();
      void signIn(new FormData(event.currentTarget));
    }}>
      <label>Owner <input name="owner" autoComplete="username" autoCapitalize="none"
        autoCorrect="off" spellCheck={false} required maxLength={ownerLimit} /></label>
      <label>Password <input type="password" autoComplete="current-password" name="password" required maxLength={passwordLimit} /></label>
      <button type="submit" className="submit">Sign in</button>
    </form>
  );
}
