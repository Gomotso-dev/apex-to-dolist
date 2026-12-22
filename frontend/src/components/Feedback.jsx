import { errStyle, okStyle } from '../lib/helpers';

export default function Feedback({ error, notice }) {
  return (
    <>
      {error && <p role="alert" style={errStyle}>{error}</p>}
      {notice && <p role="status" style={okStyle}>{notice}</p>}
    </>
  );
}
