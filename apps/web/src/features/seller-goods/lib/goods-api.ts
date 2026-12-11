import { unwrapApiAction } from "@/lib/api-action-result";
import {
  createGoodsDraftAction,
  deleteGoodsDraftAction,
  getGoodsDraftAction,
  listGoodsCategoriesAction,
  listGoodsDraftsAction,
  updateGoodsDraftAction,
} from "./goods-actions";

export const goodsApi = {
  categories: async () => unwrapApiAction(await listGoodsCategoriesAction()),
  list: async (page: number) => unwrapApiAction(await listGoodsDraftsAction({ page, pageSize: 20 })),
  get: async (id: string) => unwrapApiAction(await getGoodsDraftAction(id)),
  create: async (input: unknown) => unwrapApiAction(await createGoodsDraftAction(input)),
  update: async (id: string, input: unknown) => unwrapApiAction(await updateGoodsDraftAction(id, input)),
  remove: async (id: string) => unwrapApiAction(await deleteGoodsDraftAction(id)),
};
