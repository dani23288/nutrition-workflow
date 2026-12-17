import { useEffect, useState } from 'react';
import { loadAnalysisQuota } from '../../api/meal-api';
import type { QuotaRead } from '../types/meal.types';

export function useMealQuota(authorization: string) {
  const [read, setRead] = useState<QuotaRead>();
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!authorization) return;
    const controller = new AbortController();
    void loadAnalysisQuota(authorization, controller.signal).then(quota => {
      if (!controller.signal.aborted) setRead({ authorization, quota });
    }).catch(() => {
      if (!controller.signal.aborted) setRead({ authorization, quota: null });
    });
    return () => controller.abort();
  }, [authorization, revision]);

  return {
    quota: authorization === read?.authorization ? read.quota : undefined,
    refreshQuota: () => setRevision(value => value + 1),
  };
}
