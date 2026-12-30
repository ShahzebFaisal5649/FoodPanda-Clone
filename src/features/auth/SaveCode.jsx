import { Button } from '../../shared/components/Button';
import { AuthLayout } from './AuthLayout';
import { RecoveryCode } from './RecoveryCode';

// Shown before signing in finishes, because the code cannot be read again.
export function SaveCode({ code, onDone }) {
  return (
    <AuthLayout photo="dining-hall" line="Keep this one safe." title="Save your recovery code" note="You will need it if you forget your password.">
      <RecoveryCode code={code} />
      <Button id="recovery-saved-btn" size="lg" className="w-full mt-5" onClick={onDone}>I have saved it, continue</Button>
    </AuthLayout>
  );
}
