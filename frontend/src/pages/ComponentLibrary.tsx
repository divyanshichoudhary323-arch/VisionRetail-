import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { useLiveAnnouncer } from '@/components/common/LiveAnnouncer';
import { Search, Sparkles, AlertTriangle, Layers, Bell } from 'lucide-react';

export const ComponentLibrary: React.FC = () => {
  const [modalOpen, setModalOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [inputError, setInputError] = useState('');
  const [buttonLoading, setButtonLoading] = useState(false);
  const { announce } = useLiveAnnouncer();

  const handleTestAnnouncement = () => {
    announce('Test announcement triggered for screen reader users.', 'polite');
  };

  const handleSimulateLoading = () => {
    setButtonLoading(true);
    setTimeout(() => {
      setButtonLoading(false);
      announce('Button action completed successfully.', 'assertive');
    }, 1500);
  };

  const handleValidateInput = (val: string) => {
    setInputValue(val);
    if (val.length > 0 && val.length < 3) {
      setInputError('Product query must be at least 3 characters.');
    } else {
      setInputError('');
    }
  };

  return (
    <div className="space-y-10">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold text-white flex items-center gap-3">
          <Layers className="w-8 h-8 text-cyan" aria-hidden="true" />
          Reusable Component Suite
        </h1>
        <p className="text-silver-muted text-base">
          Interactive test bench verifying component rendering, keyboard focus states, and accessibility hooks.
        </p>
      </div>

      {/* Button Variations */}
      <section aria-labelledby="buttons-heading" className="space-y-4">
        <h2 id="buttons-heading" className="text-xl font-bold text-white">
          Button Variants & States
        </h2>
        <Card>
          <CardContent className="space-y-6 pt-2">
            <div className="flex flex-wrap items-center gap-4">
              <Button variant="primary">Royal Amethyst (Primary)</Button>
              <Button variant="secondary">Deep Aubergine (Secondary)</Button>
              <Button variant="accent">Electric Cyan (Accent)</Button>
              <Button variant="warning" leftIcon={<AlertTriangle className="w-4 h-4" />}>
                Marigold (Warning)
              </Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
            </div>

            <div className="pt-4 border-t border-aubergine-border flex flex-wrap items-center gap-4">
              <Button size="sm">Small (38px)</Button>
              <Button size="md">Medium (46px - WCAG Target)</Button>
              <Button size="lg">Large (54px)</Button>
              <Button
                variant="accent"
                isLoading={buttonLoading}
                onClick={handleSimulateLoading}
              >
                {buttonLoading ? 'Processing...' : 'Click to Test Loading State'}
              </Button>
              <Button variant="primary" disabled>
                Disabled State
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Input Fields */}
      <section aria-labelledby="inputs-heading" className="space-y-4">
        <h2 id="inputs-heading" className="text-xl font-bold text-white">
          Accessible Form Inputs
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Standard Accessible Input</CardTitle>
              <CardDescription>Includes accessible label, icon, and dynamic validation</CardDescription>
            </CardHeader>
            <CardContent>
              <Input
                label="Search Product by Name"
                placeholder="e.g. Organic Almond Milk"
                leftIcon={<Search className="w-5 h-5" />}
                value={inputValue}
                onChange={(e) => handleValidateInput(e.target.value)}
                error={inputError}
                hint="Try typing 1-2 characters to see accessible error feedback."
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Screen Reader Live Announcer Test</CardTitle>
              <CardDescription>Tests ARIA live announcements for visually impaired navigation</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-silver-muted">
                Screen readers will announce changes via dedicated polite or assertive live regions without stealing focus.
              </p>
              <Button
                variant="secondary"
                leftIcon={<Bell className="w-5 h-5 text-cyan" />}
                onClick={handleTestAnnouncement}
              >
                Trigger Polite Announcement
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Badges & Modals */}
      <section aria-labelledby="badges-modals-heading" className="space-y-4">
        <h2 id="badges-modals-heading" className="text-xl font-bold text-white">
          Badges & Accessible Dialogs
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Status Badges</CardTitle>
              <CardDescription>Compact tags for product attributes, categories, and warnings</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Badge variant="cyan">AI Detection Active</Badge>
              <Badge variant="amethyst">Dairy &bull; Beverage</Badge>
              <Badge variant="warning">Contains Peanuts</Badge>
              <Badge variant="default">Default Aubergine</Badge>
              <Badge variant="outline">Expiry: Nov 2026</Badge>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Modal Dialog</CardTitle>
              <CardDescription>Full keyboard trap, backdrop blur, and Escape key listener</CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                variant="primary"
                leftIcon={<Sparkles className="w-4 h-4 text-cyan" />}
                onClick={() => setModalOpen(true)}
              >
                Open Accessible Modal
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Modal Instance */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="VisionRetail Accessible Dialog"
        description="This modal demonstrates WCAG 2.1 compliance with ESC key dismiss and focus containment."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="accent" onClick={() => setModalOpen(false)}>
              Confirm & Close
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-silver">
          <p className="text-sm">
            Accessibility features embedded in this modal:
          </p>
          <ul className="list-disc list-inside space-y-1 text-sm text-silver-muted">
            <li>Traps body scrolling while active</li>
            <li>Pressing <kbd className="px-1.5 py-0.5 rounded bg-jet text-cyan font-mono text-xs">ESC</kbd> cleanly dismisses the modal</li>
            <li>Contains <code className="text-xs bg-jet text-amethyst-light px-1">aria-labelledby</code> and <code className="text-xs bg-jet text-amethyst-light px-1">aria-describedby</code></li>
          </ul>
        </div>
      </Modal>
    </div>
  );
};
