export type SubnetProblem = {
  id: string;
  ip: string;
  cidr: number;
  subnetMask: string;
  network: string;
  firstUsable: string;
  lastUsable: string;
  broadcast: string;
  hostCount: number;
  prompt: string;
};

const masks: Record<number, string> = {
  24: "255.255.255.0",
  25: "255.255.255.128",
  26: "255.255.255.192",
  27: "255.255.255.224",
  28: "255.255.255.240",
  29: "255.255.255.248",
  30: "255.255.255.252"
};

export function generateSubnetProblem(): SubnetProblem {
  const cidr = pick([24, 25, 26, 27, 28, 29, 30]);
  const block = 256 - Number(masks[cidr].split(".").at(-1));
  const networkOctet = Math.floor(Math.random() * Math.floor(256 / block)) * block;
  const hostOffset = Math.min(block - 2, Math.max(1, Math.floor(Math.random() * block)));
  const ip = `172.20.8.${networkOctet + hostOffset}`;
  const network = `172.20.8.${networkOctet}`;
  const broadcast = `172.20.8.${networkOctet + block - 1}`;
  const firstUsable = block <= 2 ? network : `172.20.8.${networkOctet + 1}`;
  const lastUsable = block <= 2 ? broadcast : `172.20.8.${networkOctet + block - 2}`;

  return {
    id: cryptoId(),
    ip,
    cidr,
    subnetMask: masks[cidr],
    network,
    firstUsable,
    lastUsable,
    broadcast,
    hostCount: Math.max(0, block - 2),
    prompt: `Calculate the network, usable range, broadcast, host count, and dotted decimal mask for ${ip}/${cidr}.`
  };
}

export function gradeSubnetAnswer(problem: SubnetProblem, answer: Partial<SubnetProblem>) {
  const checks = [
    ["network", problem.network, answer.network],
    ["firstUsable", problem.firstUsable, answer.firstUsable],
    ["lastUsable", problem.lastUsable, answer.lastUsable],
    ["broadcast", problem.broadcast, answer.broadcast],
    ["hostCount", String(problem.hostCount), String(answer.hostCount ?? "")],
    ["subnetMask", problem.subnetMask, answer.subnetMask]
  ];

  const results = checks.map(([field, expected, actual]) => ({
    field,
    expected,
    actual,
    correct: String(expected).trim() === String(actual ?? "").trim()
  }));
  const correctCount = results.filter((item) => item.correct).length;

  return {
    score: correctCount,
    maxScore: results.length,
    percent: Math.round((correctCount / results.length) * 100),
    results,
    explanation: [
      `/${problem.cidr} equals ${problem.subnetMask}.`,
      `Magic number: 256 - ${problem.subnetMask.split(".").at(-1)} = ${256 - Number(problem.subnetMask.split(".").at(-1))}.`,
      `Network ${problem.network}, broadcast ${problem.broadcast}, usable range ${problem.firstUsable} through ${problem.lastUsable}.`
    ]
  };
}

function pick<T>(items: T[]) {
  return items[Math.floor(Math.random() * items.length)];
}

function cryptoId() {
  return Math.random().toString(36).slice(2, 10);
}
