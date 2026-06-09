"use client";
import { useEffect, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther, formatEther } from "viem";
import { ConnectButton } from "./ConnectButton";

const ADDR = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x0") as `0x${string}`;
const ABI = [
  { name: "addWeight", type: "function", stateMutability: "payable", inputs: [], outputs: [] },
  { name: "withdrawWeight", type: "function", stateMutability: "nonpayable", inputs: [{ name: "amount", type: "uint256" }], outputs: [] },
  { name: "delegate", type: "function", stateMutability: "nonpayable", inputs: [{ name: "to", type: "address" }], outputs: [] },
  { name: "undelegate", type: "function", stateMutability: "nonpayable", inputs: [], outputs: [] },
  { name: "create", type: "function", stateMutability: "nonpayable", inputs: [{ name: "title", type: "string" }, { name: "durationHours", type: "uint256" }], outputs: [] },
  { name: "vote", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }, { name: "support", type: "bool" }], outputs: [] },
  { name: "votingPower", type: "function", stateMutability: "view", inputs: [{ name: "u", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "weight", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "delegateOf", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ type: "address" }] },
  { name: "getProposal", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "creator", type: "address" }, { name: "title", type: "string" }, { name: "yes", type: "uint256" }, { name: "no", type: "uint256" }, { name: "endTime", type: "uint256" }, { name: "closed", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "totalProposals", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;
const fmt = (a: string) => `${a.slice(0,6)}...${a.slice(-4)}`;

export default function App() {
  const { address, isConnected } = useAccount();
  const [w, setW] = useState("10");
  const [delTo, setDelTo] = useState("");
  const [viewId, setViewId] = useState("0");
  const [title, setTitle] = useState("");
  const { data: power, refetch: rPow } = useReadContract({ address: ADDR, abi: ABI, functionName: "votingPower", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: weight, refetch: rWt } = useReadContract({ address: ADDR, abi: ABI, functionName: "weight", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: delegatedTo, refetch: rDel } = useReadContract({ address: ADDR, abi: ABI, functionName: "delegateOf", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: total, refetch: rTotal } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalProposals" });
  const { data: p, refetch: rP } = useReadContract({ address: ADDR, abi: ABI, functionName: "getProposal", args: [BigInt(viewId||"0")] });
  const { writeContract, data: txHash, isPending, reset } = useWriteContract();
  const { isSuccess, isLoading: isConfirming } = useWaitForTransactionReceipt({ hash: txHash, query: { enabled: !!txHash } });
  useEffect(() => { if(!isSuccess) return; rPow(); rWt(); rDel(); rTotal(); rP(); reset(); setTitle(""); }, [isSuccess]); // eslint-disable-line
  const busy = isPending || isConfirming;
  const isDelegated = delegatedTo && delegatedTo !== "0x0000000000000000000000000000000000000000";

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3"><span className="text-2xl">🗳️</span><span className="font-bold text-lg">Arc Delegate</span><span className="text-xs bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 px-2 py-0.5 rounded-full">{total?.toString() ?? "0"} proposals</span></div>
        <ConnectButton />
      </header>
      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-8 space-y-6">
        <div className="text-center"><h1 className="text-4xl font-extrabold bg-gradient-to-br from-indigo-400 to-blue-500 bg-clip-text text-transparent">Liquid Delegation 🗳️</h1><p className="text-gray-400 text-sm mt-1">Add weight, delegate, or vote directly</p></div>
        {busy && <div className="text-center text-sm text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 rounded-xl py-3 animate-pulse">{isPending ? "Confirm in wallet..." : "Processing..."}</div>}
        {isConnected && <div className="bg-gray-900 border border-indigo-500/20 rounded-2xl p-5 grid grid-cols-2 gap-3 text-center"><div><div className="text-xs text-gray-500">My weight</div><div className="font-bold">{weight?formatEther(weight):"0"} USDC</div></div><div><div className="text-xs text-gray-500">Voting power</div><div className="font-bold text-indigo-400">{power?formatEther(power):"0"}</div></div></div>}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-3">
          <div className="flex gap-2"><input value={w} onChange={e=>setW(e.target.value)} type="number" className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-sm focus:outline-none" /><button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"addWeight",value:parseEther(w||"0")})} disabled={!isConnected||busy} className="px-4 py-2 bg-indigo-500 text-white font-bold rounded-xl hover:bg-indigo-400 disabled:opacity-40 text-sm">{busy?"...":"Add Weight"}</button></div>
          {isDelegated ? <div className="flex justify-between items-center"><span className="text-sm text-gray-400">Delegated to {fmt(delegatedTo)}</span><button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"undelegate"})} disabled={busy} className="px-3 py-1.5 bg-gray-700 text-white rounded-lg text-sm">Undelegate</button></div> : <div className="flex gap-2"><input value={delTo} onChange={e=>setDelTo(e.target.value)} placeholder="Delegate to 0x..." className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none" /><button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"delegate",args:[delTo as `0x${string}`]})} disabled={busy||!delTo} className="px-3 py-2 bg-gray-700 text-white font-semibold rounded-xl hover:bg-gray-600 disabled:opacity-40 text-sm">Delegate</button></div>}
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 flex gap-2"><input value={title} onChange={e=>setTitle(e.target.value)} placeholder="New proposal title" className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-sm focus:outline-none" /><button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"create",args:[title,BigInt(72)]})} disabled={!isConnected||busy||!title} className="px-4 py-2 bg-indigo-500 text-white font-bold rounded-xl hover:bg-indigo-400 disabled:opacity-40 text-sm">{busy?"...":"Propose"}</button></div>
        <div className="space-y-3">
          <input value={viewId} onChange={e=>setViewId(e.target.value)} placeholder="Proposal ID" type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500" />
          {p && <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
            <h3 className="font-bold">{p.title}</h3>
            <div className="flex justify-between text-sm"><span className="text-green-400">✅ {formatEther(p.yes)}</span><span className="text-red-400">❌ {formatEther(p.no)}</span></div>
            <div className="flex gap-2"><button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"vote",args:[BigInt(viewId),true]})} disabled={busy||!power} className="flex-1 py-2.5 bg-green-500 text-black font-bold rounded-xl hover:bg-green-400 disabled:opacity-40">{busy?"...":"Vote Yes"}</button><button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"vote",args:[BigInt(viewId),false]})} disabled={busy||!power} className="flex-1 py-2.5 bg-red-500 text-white font-bold rounded-xl hover:bg-red-400 disabled:opacity-40">{busy?"...":"Vote No"}</button></div>
          </div>}
        </div>
      </main>
      <footer className="border-t border-gray-800 py-4 text-center text-gray-600 text-xs">Built on <a href="https://arc.network" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">Arc Network</a></footer>
    </div>
  );
}
