import { serverEnvironment } from "./server";

/** Lists every live generated document across all containers in an environment. */
export const chatDocumentsList = serverEnvironment.chatDocumentsList;

/** Soft-deletes a generated document row (leaves the file on disk untouched) and refreshes the list. */
export const deleteChatDocument = serverEnvironment.deleteChatDocument;
