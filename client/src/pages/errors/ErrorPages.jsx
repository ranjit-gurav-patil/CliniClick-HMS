import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ShieldOff, Blocks, FileQuestion, ArrowLeft } from 'lucide-react';
import { BrandLogo } from '../../components/brand/BrandLogo.jsx';
import { Button } from '../../components/ui/Button.jsx';

function ErrorShell({ icon: Icon, code, title, description }) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
      <BrandLogo size="sm" className="mb-8" />
      <div className="bg-white border border-slate-200 rounded-3xl shadow-soft p-8 max-w-md w-full space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center mx-auto">
          <Icon className="w-6 h-6" />
        </div>
        <p className="text-xs font-extrabold uppercase tracking-widest text-brand-700">{code}</p>
        <h1 className="text-xl font-extrabold text-slate-900">{title}</h1>
        <p className="text-sm text-slate-500 leading-relaxed">{description}</p>
        <div className="pt-2">
          <Link to="/">
            <Button icon={ArrowLeft}>Go Back Home</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <ErrorShell
      icon={FileQuestion}
      code="Page Unavailable"
      title="We couldn't find that page"
      description="The link may be old or the page may have moved. Use the button below to return home."
    />
  );
}

export function UnauthorizedPage() {
  return (
    <ErrorShell
      icon={ShieldOff}
      code="Restricted Area"
      title="You don't have access to this page"
      description="This section is limited to authorized hospital staff. Please contact your Hospital Administrator if you need access."
    />
  );
}

export function ModuleDisabledPage() {
  const [params] = useSearchParams();
  const mod = params.get('module');
  return (
    <ErrorShell
      icon={Blocks}
      code="Feature Turned Off"
      title="This hospital feature is currently paused"
      description={`The "${mod ? mod.replace(/_/g, ' ') : 'selected'}" section has been switched off by your hospital administrator. All previous records remain safely stored.`}
    />
  );
}
