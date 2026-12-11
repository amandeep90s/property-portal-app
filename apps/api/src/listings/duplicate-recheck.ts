export function needsDuplicateRecheck(candidate: {
  status: string;
  firstMatchRevision: number;
  secondMatchRevision: number;
  firstRevision: number;
  secondRevision: number;
}): boolean {
  return (
    candidate.status !== "PENDING" &&
    (candidate.firstMatchRevision !== candidate.firstRevision ||
      candidate.secondMatchRevision !== candidate.secondRevision)
  );
}
