import { SignInForm } from './diary/components/SignInForm';
import { useDiary } from './diary/hooks/useDiary';
import { Journal } from './journal/components/Journal';
import { JournalHeader } from './journal/components/JournalHeader';
import { useScreenFocus } from './journal/hooks/useScreenFocus';

export function App() {
  const diary = useDiary();
  const { authorization, state } = diary;
  const main = useScreenFocus(authorization ? 'journal' : 'sign-in');

  if (authorization) return <Journal key={authorization} diary={diary} />;

  return (
    <>
      <JournalHeader />
      <main className="journal-main sign-in-layout" ref={main}>
        <section className="sign-in">
          <h1 tabIndex={-1} data-screen-heading>Sign in</h1>
          {state.status === 'loading' && <p role="status">Connecting…</p>}
          {state.status === 'disabled' && <p role="alert">Sign-in is unavailable. The meal diary is not configured.</p>}
          {state.status === 'error' && (
            <>
              <p role="alert">{state.error}</p>
              <button type="button" onClick={diary.refresh}>Retry loading meals</button>
            </>
          )}
          {(state.status === 'signedOut' || state.status === 'signingIn') && (
            <SignInForm signIn={diary.signIn} pending={state.status === 'signingIn'}
              error={state.status === 'signedOut' ? state.error : undefined} />
          )}
        </section>
      </main>
    </>
  );
}
