import { rpc } from "@stellar/stellar-sdk";

export function createRpcClient(rpcUrl: string): rpc.Server {
  return new rpc.Server(rpcUrl);
}
