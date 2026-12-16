import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CreditCard, Trash2, X } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { deleteSavedCard, listSavedCards } from '@/lib/saved-cards';

interface SavedCardsDialogProps {
  open: boolean;
  loadingCard: boolean;
  onClose: () => void;
  onOpenCard: (id: string) => Promise<void>;
  onDeleted: (id: string) => void;
}

export function SavedCardsDialog({ open, loadingCard, onClose, onOpenCard, onDeleted }: SavedCardsDialogProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState('');
  const cardsQuery = useQuery({
    queryKey: ['saved-cards', user?.id],
    queryFn: listSavedCards,
    enabled: open && Boolean(user),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => {
      if (!user) throw new Error('Sign in required');
      return deleteSavedCard(id, user.id);
    },
    onSuccess: (_data, id) => {
      setActionError('');
      onDeleted(id);
      void queryClient.invalidateQueries({ queryKey: ['saved-cards', user?.id] });
    },
    onError: () => setActionError('The card could not be deleted. Please try again.'),
  });

  if (!open || !user) return null;

  function removeCard(id: string, title: string) {
    if (window.confirm(`Delete “${title}”? This cannot be undone.`)) deleteMutation.mutate(id);
  }

  return <div className="modal-overlay" onClick={onClose}>
    <section className="help-modal saved-modal" role="dialog" aria-modal="true" aria-labelledby="saved-title" onClick={(event) => event.stopPropagation()}>
      <button className="modal-close" aria-label="Close saved cards" onClick={onClose}><X size={20} /></button>
      <span className="modal-icon"><CreditCard size={26} /></span>
      <h2 id="saved-title">Your saved cards</h2>
      <p>Open a card to continue editing, or delete one you no longer need.</p>
      <div className="saved-card-list" aria-live="polite">
        {cardsQuery.isPending && <div className="saved-empty">Loading your cards…</div>}
        {cardsQuery.isError && <div className="saved-empty" role="alert">Your cards couldn’t be loaded. Close this window and try again.</div>}
        {cardsQuery.data?.length === 0 && <div className="saved-empty"><CreditCard size={28} /><strong>No saved cards yet</strong><span>Use “Save card” in the editor to keep your current design.</span></div>}
        {cardsQuery.data?.map((savedCard) => <article className="saved-card-row" key={savedCard.id}>
          <button className="saved-card-open" onClick={() => onOpenCard(savedCard.id)} disabled={loadingCard || deleteMutation.isPending}>
            <span className="saved-card-icon"><CreditCard size={18} /></span>
            <span className="saved-card-copy"><strong>{savedCard.title}</strong><span>Updated {new Date(savedCard.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span></span>
            <ArrowRight size={17} />
          </button>
          <button className="saved-card-delete" aria-label={`Delete ${savedCard.title}`} onClick={() => removeCard(savedCard.id, savedCard.title)} disabled={loadingCard || deleteMutation.isPending}><Trash2 size={16} /></button>
        </article>)}
      </div>
      {(actionError || loadingCard) && <p className="auth-error" role={actionError ? 'alert' : 'status'}>{actionError || 'Opening your card…'}</p>}
    </section>
  </div>;
}
