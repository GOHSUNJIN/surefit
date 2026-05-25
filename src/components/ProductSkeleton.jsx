export default function ProductSkeleton() {
  return (
    <div className="cproduct cproduct--skeleton" aria-hidden="true">
      <div className="cproduct__visual skeleton-block" />
      <div className="cproduct__meta">
        <div className="skeleton-line" style={{ width: '38%', marginBottom: 8 }} />
        <div className="skeleton-line" style={{ width: '72%', marginBottom: 8 }} />
        <div className="skeleton-line" style={{ width: '28%' }} />
      </div>
    </div>
  )
}
