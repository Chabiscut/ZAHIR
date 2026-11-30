export default function PolicyPage({ title, intro, notice, children }) {
  return (
    <div className="container section policy-page">
      <header className="policy-header">
        <p className="policy-eyebrow">ZAHIR · CUSTOMER INFORMATION</p>
        <h1>{title}</h1>
        <p className="policy-intro">{intro}</p>
        {notice && <aside className="policy-notice">{notice}</aside>}
      </header>
      <div className="policy-body">{children}</div>
    </div>
  );
}
