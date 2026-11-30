import { Query } from "node-appwrite";
import { listDocuments } from "@/utils/databases";

/**
 * Fetches all matching documents across Appwrite pages using offset pagination.
 *
 * @param {string} tableId - Collection/table key in `collections`.
 * @param {Array} [baseQueries=[]] - Base Appwrite query filters/sorts.
 * @param {Object} client - Authenticated Appwrite client.
 * @param {number} [pageSize=100] - Number of rows per page.
 * @returns {Promise<Array<Object>>} Complete list of fetched rows.
 */
export async function listAllDocuments(
    tableId,
    baseQueries = [],
    client,
    pageSize = 100,
) {
    const rows = [];
    let offset = 0;

    while (true) {
        const queries = [...baseQueries, Query.limit(pageSize)];
        if (offset > 0) {
            queries.push(Query.offset(offset));
        }

        const res = await listDocuments(tableId, queries, client);
        const batch = res?.rows || [];
        rows.push(...batch);

        if (
            batch.length < pageSize ||
            rows.length >= (res?.total ?? rows.length)
        ) {
            break;
        }
        offset += batch.length;
    }

    return rows;
}
