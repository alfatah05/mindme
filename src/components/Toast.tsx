// .toast#toast: teks terakhir tetap ada, class show selama 1,9 dtk (toastStore).
import { useToastStore } from '../store/toastStore';

export function Toast() {
  const msg = useToastStore((s) => s.msg);
  const show = useToastStore((s) => s.show);
  return (
    <div className={'toast' + (show ? ' show' : '')} id="toast" role="status" aria-live="polite">
      {msg}
    </div>
  );
}
