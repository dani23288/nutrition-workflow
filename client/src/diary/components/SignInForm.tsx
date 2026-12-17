import { ownerLimit, passwordLimit } from '../../../../shared/diary/diary.consts';
import type { SignInProps } from '../types/diary.types';

export function SignInForm({ signIn, pending, error }: SignInProps) {
  return (
    <form className="sign-in-form" onSubmit={event => {
      event.preventDefault();
      if (!pending) void signIn(new FormData(event.currentTarget));
    }}>
      <fieldset disabled={pending}>
        <label>Owner <input name="owner" autoComplete="username" autoCapitalize="none"
          autoCorrect="off" spellCheck={false} required maxLength={ownerLimit} /></label>
        <label>Password <input type="password" autoComplete="current-password" name="password" required maxLength={passwordLimit} /></label>
      </fieldset>
      {error && <p role="alert">{error}</p>}
      <button type="submit" className="primary" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
      {pending && <p className="sr-only" role="status">Signing in…</p>}
    </form>
  );
}
