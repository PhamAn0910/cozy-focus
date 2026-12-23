import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Switch } from '@/components/ui/switch';
import { onStateChange, readState, writeState } from '@/lib/session';

export function NewTabSetting() {
  const [replaceNewTab, setReplaceNewTab] = useState<boolean | null>(null);

  useEffect(() => {
    const refresh = () => readState().then((state) => setReplaceNewTab(state.replaceNewTab));
    void refresh();
    return onStateChange(refresh);
  }, []);

  if (replaceNewTab === null) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4, duration: 0.5 }}
      className="flex items-center gap-3"
    >
      <label htmlFor="replace-new-tab" className="cursor-pointer text-sm font-medium text-muted-foreground">
        Open in every new tab
      </label>
      <Switch
        id="replace-new-tab"
        checked={replaceNewTab}
        onCheckedChange={(checked) => void writeState({ replaceNewTab: checked })}
      />
    </motion.div>
  );
}
