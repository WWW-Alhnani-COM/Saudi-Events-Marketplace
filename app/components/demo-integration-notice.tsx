type DemoIntegrationNoticeProps = {
  serviceName: string;
  detail?: string;
};

export function DemoIntegrationNotice({ serviceName, detail }: DemoIntegrationNoticeProps) {
  return (
    <aside className="demo-integration-notice" role="status" aria-live="polite">
      <strong>تنبيه: هذه الخاصية تجريبية حالياً</strong>
      <p>{detail || `لم يتم ربط المنصة حالياً مع خدمة ${serviceName}، ولا يتم إرسال أي طلبات أو بيانات إليها.`}</p>
      <p>بعد انتهاء مرحلة التجربة، سيتم تنفيذ التكامل وربط المنصة مع {serviceName} بعد اعتماد الخدمة المطلوبة.</p>
    </aside>
  );
}
