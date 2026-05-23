import type { Difficulty, Prisma, QuestionType } from "@prisma/client";
import { env } from "../config/env.js";
import { DOMAINS, EXAM_BLUEPRINT, OSI_LAYERS, PROTOCOL_REFERENCES, getDomainByName } from "../data/syllabus.js";

export type QuestionDraft = {
  domain: string;
  topic: string;
  type: QuestionType;
  difficulty: Difficulty;
  stem: string;
  scenario?: string;
  commandOutput?: string;
  diagram?: Prisma.InputJsonValue;
  options: Prisma.InputJsonValue;
  correctAnswer: Prisma.InputJsonValue;
  explanation: Prisma.InputJsonValue;
  pbqConfig?: Prisma.InputJsonValue;
  tags: Prisma.InputJsonValue;
  generatedByAi: boolean;
};

export type GenerateQuestionInput = {
  domain: string;
  topic?: string;
  type: QuestionType;
  difficulty: Difficulty;
  weakTopics?: string[];
  recentStems?: string[];
};

export async function generateQuestionDraft(input: GenerateQuestionInput): Promise<QuestionDraft> {
  if (env.OPENAI_API_KEY) {
    const aiQuestion = await tryGenerateWithOpenAI(input);
    if (aiQuestion) return aiQuestion;
  }

  return generateFallbackQuestion(input);
}

async function tryGenerateWithOpenAI(input: GenerateQuestionInput): Promise<QuestionDraft | null> {
  try {
    const { default: OpenAI } = await import("openai");
    const client = new OpenAI({ apiKey: env.OPENAI_API_KEY });
    const domain = getDomainByName(input.domain);
    const prompt = {
      exam: EXAM_BLUEPRINT,
      allowedDomain: domain.name,
      allowedTopics: domain.topics,
      requestedTopic: input.topic,
      requestedType: input.type,
      difficulty: input.difficulty,
      weakTopics: input.weakTopics ?? [],
      avoidSimilarStems: input.recentStems ?? [],
      styleRules: [
        "Use CompTIA Network+ N10-009 style.",
        "Make the question scenario-based or practical when possible.",
        "Use plausible distractors.",
        "Only use the provided syllabus topics and protocol references.",
        "Return one JSON object with stem, scenario, commandOutput, options, correctAnswer, explanation, pbqConfig, tags."
      ],
      protocolReferences: PROTOCOL_REFERENCES,
      osiLayers: OSI_LAYERS
    };

    const completion = await client.chat.completions.create({
      model: env.OPENAI_MODEL,
      response_format: { type: "json_object" },
      temperature: 0.7,
      messages: [
        {
          role: "system",
          content:
            "You generate certification-level CompTIA Network+ N10-009 practice questions. Stay strictly within the supplied syllabus facts. Do not mention copyrighted course notes."
        },
        {
          role: "user",
          content: JSON.stringify(prompt)
        }
      ]
    });

    const content = completion.choices[0]?.message.content;
    if (!content) return null;
    const parsed = JSON.parse(content) as Partial<QuestionDraft>;

    if (!parsed.stem || !parsed.options || !parsed.correctAnswer || !parsed.explanation) return null;
    return {
      domain: domain.name,
      topic: parsed.topic ?? input.topic ?? pick(domain.topics),
      type: input.type,
      difficulty: input.difficulty,
      stem: parsed.stem,
      scenario: parsed.scenario,
      commandOutput: parsed.commandOutput,
      diagram: parsed.diagram,
      options: parsed.options,
      correctAnswer: parsed.correctAnswer,
      explanation: parsed.explanation,
      pbqConfig: parsed.pbqConfig,
      tags: parsed.tags ?? [input.type.toLowerCase(), input.topic ?? domain.name],
      generatedByAi: true
    };
  } catch (error) {
    console.warn("AI generation failed; using deterministic fallback.", error instanceof Error ? error.message : error);
    return null;
  }
}

function generateFallbackQuestion(input: GenerateQuestionInput): QuestionDraft {
  const domain = getDomainByName(input.domain);
  const topic = input.topic ?? pick(domain.topics);

  if (input.type === "SUBNETTING" || topic.toLowerCase().includes("subnet")) {
    return subnettingQuestion(domain.name, input.difficulty);
  }
  if (input.type === "PBQ" || input.type === "DRAG_DROP" || input.type === "MATCHING") {
    return pbqQuestion(domain.name, topic, input.type, input.difficulty);
  }
  if (input.type === "CLI_SIMULATION" || topic.includes("CLI")) {
    return cliQuestion(domain.name, input.difficulty);
  }
  if (input.type === "LOG_ANALYSIS" || topic.includes("Logging")) {
    return logQuestion(domain.name, input.difficulty);
  }
  if (topic.includes("Ports") || topic.includes("Protocol")) {
    return protocolQuestion(domain.name, input.difficulty);
  }
  if (topic.includes("OSI")) {
    return osiQuestion(domain.name, input.difficulty);
  }
  if (topic.includes("Cloud") || topic === "VPC" || topic === "NFV") {
    return cloudQuestion(domain.name, topic, input.difficulty);
  }
  if (topic.includes("VLAN") || topic.includes("Trunking")) {
    return vlanQuestion(domain.name, input.difficulty);
  }

  return troubleshootingScenario(domain.name, topic, input.type, input.difficulty);
}

function protocolQuestion(domain: string, difficulty: Difficulty): QuestionDraft {
  const protocol = pick(PROTOCOL_REFERENCES);
  const distractors = PROTOCOL_REFERENCES.filter((item) => item.name !== protocol.name).slice(0, 3);
  const options = [protocol, ...distractors]
    .sort(() => Math.random() - 0.5)
    .map((item, index) => ({ id: letter(index), text: `${item.name} ${item.ports.join(", ")}` }));
  const correct = options.find((option) => option.text.startsWith(protocol.name))?.id ?? "A";

  return {
    domain,
    topic: "Ports and Protocols",
    type: "MULTIPLE_CHOICE",
    difficulty,
    stem: `A technician needs the correct port reference for ${protocol.purpose.toLowerCase()} Which protocol/port pairing is correct?`,
    options,
    correctAnswer: correct,
    explanation: {
      correct: `${protocol.name} uses ${protocol.ports.join(" and ")} for ${protocol.purpose.toLowerCase()}`,
      wrong: Object.fromEntries(distractors.map((item) => [item.name, `${item.name} is associated with ${item.purpose.toLowerCase()}`])),
      protocolDetails: `${protocol.name}: ${protocol.ports.join(", ")} over ${protocol.transport}.`,
      osiLayer: "Application layer service using transport-layer ports.",
      examTip: "Memorize port/protocol pairs, but also know whether the protocol is secure, clear text, connection-oriented, or connectionless.",
      realWorldExample: "Firewall change requests usually require exact protocol, source, destination, and port."
    },
    tags: ["ports", "protocols", protocol.name.toLowerCase()],
    generatedByAi: false
  };
}

function subnettingQuestion(domain: string, difficulty: Difficulty): QuestionDraft {
  const cidr = pick([26, 27, 28, 29]);
  const maskMap: Record<number, string> = {
    26: "255.255.255.192",
    27: "255.255.255.224",
    28: "255.255.255.240",
    29: "255.255.255.248"
  };
  const blockSize = 256 - Number(maskMap[cidr].split(".").at(-1));
  const subnet = pick([0, blockSize, blockSize * 2, blockSize * 3, blockSize * 4]);
  const host = subnet + Math.min(blockSize - 2, Math.max(1, Math.floor(blockSize / 2)));
  const network = `10.24.16.${subnet}/${cidr}`;
  const usable = `10.24.16.${subnet + 1}-10.24.16.${subnet + blockSize - 2}`;
  const broadcast = `10.24.16.${subnet + blockSize - 1}`;

  return {
    domain,
    topic: "Subnetting",
    type: "SUBNETTING",
    difficulty,
    stem: `A host has address 10.24.16.${host}/${cidr}. Which network, usable range, and broadcast address are correct?`,
    options: [
      { id: "A", text: `${network}, usable ${usable}, broadcast ${broadcast}` },
      { id: "B", text: `10.24.16.${Math.max(0, subnet - 1)}/${cidr}, usable 10.24.16.${subnet}-10.24.16.${subnet + blockSize - 3}, broadcast 10.24.16.${subnet + blockSize - 2}` },
      { id: "C", text: `10.24.16.${subnet + blockSize}/${cidr}, usable 10.24.16.${subnet + blockSize + 1}-10.24.16.${subnet + blockSize * 2 - 2}, broadcast 10.24.16.${subnet + blockSize * 2 - 1}` },
      { id: "D", text: `10.24.16.${host}/${cidr}, usable 10.24.16.${host + 1}-10.24.16.${host + blockSize - 2}, broadcast 10.24.16.${host + blockSize - 1}` }
    ],
    correctAnswer: "A",
    explanation: {
      correct: `/${cidr} is ${maskMap[cidr]}; the magic number is ${blockSize}. The host falls in the ${subnet}-${subnet + blockSize - 1} block.`,
      wrong: {
        B: "This starts on a non-boundary address and shifts the usable range incorrectly.",
        C: "This is the next subnet, not the subnet containing the host.",
        D: "A host address is not the same as the network address."
      },
      protocolDetails: `CIDR /${cidr} provides ${blockSize - 2} usable IPv4 host addresses in each subnet.`,
      osiLayer: "Network layer.",
      examTip: "For subnetting PBQs, calculate block size first, then network, broadcast, and usable range.",
      realWorldExample: "Server VLANs are commonly carved into small CIDR blocks to reduce broadcast scope."
    },
    tags: ["subnetting", "cidr", "magic-number"],
    generatedByAi: false
  };
}

function pbqQuestion(domain: string, topic: string, type: QuestionType, difficulty: Difficulty): QuestionDraft {
  if (type === "MATCHING") {
    return {
      domain,
      topic: topic || "OSI Model",
      type,
      difficulty,
      stem: "Match each OSI layer to the most likely troubleshooting clue.",
      options: {
        prompts: ["Physical", "Data Link", "Network", "Transport"],
        choices: ["Bad cable or connector", "MAC address switching or VLAN issue", "IP routing issue", "TCP/UDP port or session behavior"]
      },
      correctAnswer: {
        Physical: "Bad cable or connector",
        "Data Link": "MAC address switching or VLAN issue",
        Network: "IP routing issue",
        Transport: "TCP/UDP port or session behavior"
      },
      explanation: {
        correct: "The clues map to the OSI troubleshooting layers: Physical, Data Link, Network, and Transport.",
        wrong: {
          "Physical as routing": "Routing is a Layer 3 function, not a cabling function.",
          "Transport as VLAN": "VLAN tagging and switching are Layer 2 topics."
        },
        osiLayer: "Layers 1-4.",
        examTip: "CompTIA questions often hide the answer in layer-specific wording.",
        realWorldExample: "A structured troubleshooting process starts at the layer suggested by the symptom."
      },
      tags: ["pbq", "matching", "osi"],
      generatedByAi: false
    };
  }

  return {
    domain,
    topic: "Firewall ACLs",
    type: "PBQ",
    difficulty: "HARD_PBQ",
    stem: "Build an ACL that allows secure web access and DNS from the user subnet while denying Telnet to the server subnet.",
    scenario: "User subnet 10.30.10.0/24, DNS server 10.60.1.53, server subnet 10.60.1.0/24. Internet destinations are represented as any.",
    options: [],
    correctAnswer: {
      allow: ["10.30.10.0/24 any tcp/443", "10.30.10.0/24 10.60.1.53 udp/53"],
      deny: ["10.30.10.0/24 10.60.1.0/24 tcp/23"]
    },
    pbqConfig: {
      labType: "ACL_BUILDER",
      scoring: "partial",
      rules: [
        { action: "allow", source: "10.30.10.0/24", destination: "any", protocol: "tcp", port: "443" },
        { action: "allow", source: "10.30.10.0/24", destination: "10.60.1.53", protocol: "udp", port: "53" },
        { action: "deny", source: "10.30.10.0/24", destination: "10.60.1.0/24", protocol: "tcp", port: "23" }
      ]
    },
    explanation: {
      correct: "The ACL permits HTTPS and DNS while blocking insecure Telnet to the server subnet.",
      wrong: {
        "permit any": "Overly broad permits do not meet least privilege.",
        "deny 53": "Denying DNS would break name resolution.",
        "allow 23": "Telnet is clear text and explicitly disallowed by the requirement."
      },
      protocolDetails: "HTTPS TCP/443, DNS UDP/53, Telnet TCP/23.",
      osiLayer: "Layer 3/4 filtering.",
      examTip: "ACL PBQs usually test order, implicit deny, and least-privilege rule specificity.",
      realWorldExample: "Cloud security groups and firewall ACLs both use source, destination, protocol, and port logic."
    },
    tags: ["pbq", "acl", "firewall"],
    generatedByAi: false
  };
}

function cliQuestion(domain: string, difficulty: Difficulty): QuestionDraft {
  return {
    domain,
    topic: "CLI Networking Commands",
    type: "CLI_SIMULATION",
    difficulty,
    stem: "A user can reach 172.16.20.10 by IP address but not by hostname. Which command best validates the suspected failure?",
    commandOutput: "C:\\> ping filesrv01\nPing request could not find host filesrv01. Please check the name and try again.\n\nC:\\> ping 172.16.20.10\nReply from 172.16.20.10: bytes=32 time=2ms TTL=63",
    options: [
      { id: "A", text: "nslookup filesrv01" },
      { id: "B", text: "arp -d *" },
      { id: "C", text: "tracert 172.16.20.10" },
      { id: "D", text: "netstat -r" }
    ],
    correctAnswer: "A",
    explanation: {
      correct: "The host is reachable by IP, so the next focused test is DNS/name resolution with nslookup.",
      wrong: {
        B: "Clearing ARP does not test DNS and the IP path already works.",
        C: "tracert to the IP may show the path, but it does not validate hostname resolution.",
        D: "netstat -r shows routes; routing is less likely because the IP address works."
      },
      protocolDetails: "DNS uses UDP/53 for common queries and TCP/53 when needed.",
      osiLayer: "Application layer symptom with lower-layer reachability confirmed.",
      examTip: "If IP succeeds and name fails, pick DNS-focused troubleshooting.",
      realWorldExample: "Incorrect DNS search suffixes often break short hostnames while FQDNs still work."
    },
    tags: ["cli", "dns", "troubleshooting"],
    generatedByAi: false
  };
}

function logQuestion(domain: string, difficulty: Difficulty): QuestionDraft {
  return {
    domain,
    topic: "Syslog",
    type: "LOG_ANALYSIS",
    difficulty,
    stem: "Which issue is most directly indicated by this switch log?",
    commandOutput: "%SPANTREE-2-BLOCK_BPDUGUARD: Received BPDU on PortFast enabled interface Gi1/0/19, disabling interface\n%PM-4-ERR_DISABLE: bpduguard error detected on Gi1/0/19",
    options: [
      { id: "A", text: "A switch or bridge was connected to an access port" },
      { id: "B", text: "A DNS server stopped responding" },
      { id: "C", text: "The DHCP scope is exhausted" },
      { id: "D", text: "The wireless controller rejected the AP certificate" }
    ],
    correctAnswer: "A",
    explanation: {
      correct: "BPDU Guard disables PortFast access ports that receive BPDUs, commonly due to a connected switch.",
      wrong: {
        B: "DNS failures do not generate STP BPDU Guard logs.",
        C: "DHCP exhaustion would affect address assignment, not STP protection.",
        D: "AP certificate issues would appear in wireless controller logs, not as switch BPDU Guard err-disable."
      },
      protocolDetails: "STP uses BPDUs to prevent Layer 2 loops.",
      osiLayer: "Data Link layer.",
      examTip: "BPDU Guard and err-disable in the same log almost always mean an STP protection event.",
      realWorldExample: "Access ports facing users commonly enable PortFast and BPDU Guard to prevent accidental loops."
    },
    tags: ["syslog", "stp", "bpdu"],
    generatedByAi: false
  };
}

function osiQuestion(domain: string, difficulty: Difficulty): QuestionDraft {
  return {
    domain,
    topic: "OSI Model",
    type: "MULTIPLE_CHOICE",
    difficulty,
    stem: "A technician replaces a damaged patch cable and the link light returns. Which OSI layer was most directly involved?",
    options: [
      { id: "A", text: "Layer 1 - Physical" },
      { id: "B", text: "Layer 2 - Data Link" },
      { id: "C", text: "Layer 3 - Network" },
      { id: "D", text: "Layer 4 - Transport" }
    ],
    correctAnswer: "A",
    explanation: {
      correct: "Cabling, connectors, signaling, and link lights are Physical layer concerns.",
      wrong: {
        B: "Layer 2 involves frames, MAC addresses, switching, VLANs, and STP.",
        C: "Layer 3 involves IP addressing and routing.",
        D: "Layer 4 involves TCP/UDP transport behavior and ports."
      },
      osiLayer: "Layer 1.",
      examTip: "Cables, optics, adapters, punch-downs, and electrical/optical signaling point to Layer 1.",
      realWorldExample: "A failed copper patch cable can look like a total network outage for a single endpoint."
    },
    tags: ["osi", "physical-layer"],
    generatedByAi: false
  };
}

function cloudQuestion(domain: string, topic: string, difficulty: Difficulty): QuestionDraft {
  return {
    domain,
    topic,
    type: "SCENARIO",
    difficulty,
    stem: "A company wants private cloud subnets to initiate outbound updates without allowing unsolicited inbound internet connections. Which cloud component best fits?",
    options: [
      { id: "A", text: "VPC NAT gateway" },
      { id: "B", text: "Network security list that permits any inbound traffic" },
      { id: "C", text: "Public SaaS email application" },
      { id: "D", text: "Wireless LAN controller" }
    ],
    correctAnswer: "A",
    explanation: {
      correct: "A VPC NAT gateway lets private subnets initiate outbound connections while preventing direct inbound initiation.",
      wrong: {
        B: "Permitting any inbound traffic weakens security and does not provide NAT behavior.",
        C: "SaaS is a complete application service, not a VPC routing component.",
        D: "A wireless LAN controller manages APs and is unrelated to VPC egress."
      },
      protocolDetails: "NAT translates private source addresses to routable addresses for outbound sessions.",
      osiLayer: "Layer 3 address translation.",
      examTip: "Private subnet outbound internet without inbound exposure usually means NAT gateway.",
      realWorldExample: "Application servers in private cloud subnets use NAT gateways to download patches."
    },
    tags: ["cloud", "vpc", "nat"],
    generatedByAi: false
  };
}

function vlanQuestion(domain: string, difficulty: Difficulty): QuestionDraft {
  return {
    domain,
    topic: "VLANs",
    type: "SCENARIO",
    difficulty,
    stem: "Only VLAN 40 users fail after a trunk was changed. VLANs 10 and 20 still work. What should be checked first?",
    commandOutput: "Switch# show interfaces trunk\nPort Gi1/0/48 trunking\nVlans allowed: 10,20",
    options: [
      { id: "A", text: "Allowed VLAN list on the trunk" },
      { id: "B", text: "SMTP relay configuration" },
      { id: "C", text: "NTP server stratum" },
      { id: "D", text: "TCP ephemeral port range" }
    ],
    correctAnswer: "A",
    explanation: {
      correct: "The trunk does not allow VLAN 40, so tagged VLAN 40 frames are not carried.",
      wrong: {
        B: "SMTP does not affect VLAN trunking.",
        C: "NTP time sync does not selectively break one VLAN on a trunk.",
        D: "Ephemeral ports do not determine whether a VLAN is carried across a trunk."
      },
      protocolDetails: "802.1Q trunking tags VLAN traffic across a single link.",
      osiLayer: "Data Link layer.",
      examTip: "When one VLAN fails and others work, check VLAN existence, allowed trunks, and native VLAN mismatch.",
      realWorldExample: "Change control often misses new VLANs on upstream trunk allow lists."
    },
    tags: ["vlan", "trunking", "802.1q"],
    generatedByAi: false
  };
}

function troubleshootingScenario(domain: string, topic: string, type: QuestionType, difficulty: Difficulty): QuestionDraft {
  return {
    domain,
    topic,
    type,
    difficulty,
    stem: `An enterprise network team is troubleshooting ${topic.toLowerCase()} during a production incident. Which action best follows a structured Network+ troubleshooting approach?`,
    scenario: "Multiple users report intermittent access. Monitoring shows no total outage, and the last change was a firewall policy update.",
    options: [
      { id: "A", text: "Identify the scope, verify symptoms, and test the most likely cause before changing production settings" },
      { id: "B", text: "Disable security controls globally until users stop reporting the issue" },
      { id: "C", text: "Replace all switches in the path before reviewing logs" },
      { id: "D", text: "Assume the ISP is at fault because multiple users are affected" }
    ],
    correctAnswer: "A",
    explanation: {
      correct: "A structured troubleshooting process confirms scope, symptoms, and likely causes before applying controlled fixes.",
      wrong: {
        B: "Disabling controls globally is risky and not targeted.",
        C: "Replacing hardware before evidence gathering is disruptive and inefficient.",
        D: "Multiple users can be affected by internal configuration changes, so the ISP should not be assumed."
      },
      protocolDetails: "Use relevant logs, command output, and layer-by-layer testing based on the symptom.",
      osiLayer: "Depends on the observed symptom; use the OSI model to narrow scope.",
      examTip: "CompTIA often rewards methodical troubleshooting over dramatic changes.",
      realWorldExample: "Reviewing the firewall change log can quickly reveal a blocked application port."
    },
    tags: ["troubleshooting", topic.toLowerCase()],
    generatedByAi: false
  };
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function letter(index: number) {
  return String.fromCharCode(65 + index);
}
