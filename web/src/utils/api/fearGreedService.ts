import { api } from "./axiosInstance.ts";
import type { FearGreedResponse } from "../types/fearGreed.ts";

/**
 * Index strachu a chamtivosti + dnešní přehled trhu od AI.
 * `brief: true` přehled vygeneruje, pokud dnes ještě není - první návštěvník
 * dne na něj počká (bez cronu), proto delší timeout.
 */
export const getFearGreed = async (options: { coin?: string; brief?: boolean } = {}) => {
  return await api.get<FearGreedResponse>("fear_greed/index.php", {
    params: {
      ...(options.coin ? { coin: options.coin } : {}),
      ...(options.brief ? { brief: 1 } : {}),
    },
    timeout: options.brief ? 150000 : 20000,
  });
};
