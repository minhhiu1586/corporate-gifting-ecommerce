export function RequestState({loading,error,reload}: {loading:boolean;error?:string;reload:()=>void}) {
  if (loading) return <p role="status">Đang tải…</p>;
  if (error) return <p role="alert">{error} <button type="button" onClick={reload}>Thử lại</button></p>;
  return null;
}
