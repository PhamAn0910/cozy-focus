import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';

interface BlocklistProps {
  domains: string[];
  enabledDomains: string[];
  /** Resolves to an error message, or null when the website was added. */
  onAddDomain: (domain: string) => Promise<string | null>;
  onRemoveDomain: (domain: string) => void;
  onToggleDomain: (domain: string) => void;
  isLocked: boolean;
}

export function Blocklist({ domains, enabledDomains, onAddDomain, onRemoveDomain, onToggleDomain, isLocked }: BlocklistProps) {
  const [newDomain, setNewDomain] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newDomain.trim()) {
      const problem = await onAddDomain(newDomain);
      setError(problem);
      if (!problem) setNewDomain('');
    }
  };

  return (
    <div className="space-y-3">
      {!isLocked && <form onSubmit={handleSubmit}>
        <div className="flex items-center gap-2 bg-muted/30 rounded-xl px-4 py-3 focus-within:ring-2 focus-within:ring-ring">
          <Plus aria-hidden className="w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={newDomain}
            onChange={(e) => {
              setNewDomain(e.target.value);
              setError(null);
            }}
            aria-label="Add website to block"
            aria-invalid={Boolean(error)}
            aria-describedby="add-domain-error"
            placeholder="Add website to block..."
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
        </div>
        <p id="add-domain-error" role="alert" className="px-1 pt-2 text-xs text-destructive empty:hidden">{error}</p>
      </form>}

      <div className="space-y-1 max-h-40 overflow-y-auto custom-scrollbar">
        <AnimatePresence>
          {domains.map((domain, index) => (
            <motion.div
              key={domain}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ delay: index * 0.05 }}
              className="flex items-center gap-3 py-2 group"
            >
              <Checkbox
                aria-label={`Block ${domain}`}
                checked={enabledDomains.includes(domain)}
                onCheckedChange={() => onToggleDomain(domain)}
                disabled={isLocked}
                className="border-secondary data-[state=checked]:bg-secondary data-[state=checked]:border-secondary"
              />
              <span className="text-sm text-muted-foreground min-w-0 flex-1 truncate" title={domain}>{domain}</span>
              {!isLocked && (
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  type="button"
                  aria-label={`Remove ${domain}`}
                  onClick={() => onRemoveDomain(domain)}
                  className="rounded opacity-0 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-opacity"
                >
                  <X aria-hidden className="w-4 h-4 text-muted-foreground hover:text-destructive" />
                </motion.button>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
