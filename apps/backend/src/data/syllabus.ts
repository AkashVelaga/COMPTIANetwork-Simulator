export const EXAM_BLUEPRINT = {
  examCode: "N10-009",
  examName: "CompTIA Network+",
  simulatorName: "CompTIA Network+ Master Simulator",
  durationSeconds: 90 * 60,
  totalQuestions: 90,
  totalMarks: 100,
  minScaledScore: 100,
  maxScaledScore: 900,
  passingScaledScore: 720,
  passingPercentEquivalent: 78
} as const;

export type DomainId =
  | "NETWORKING_CONCEPTS"
  | "NETWORK_IMPLEMENTATION"
  | "NETWORK_OPERATIONS"
  | "NETWORK_SECURITY"
  | "NETWORK_TROUBLESHOOTING";

export const DOMAINS: Array<{
  id: DomainId;
  name: string;
  weight: number;
  focus: string;
  topics: string[];
}> = [
  {
    id: "NETWORKING_CONCEPTS",
    name: "Networking Concepts",
    weight: 23,
    focus: "Models, addressing, protocols, services, subnetting, cloud concepts, and ports.",
    topics: [
      "OSI Model",
      "TCP/IP Model",
      "TCP",
      "UDP",
      "ICMP",
      "IPv4",
      "IPv6",
      "Subnetting",
      "CIDR",
      "DNS",
      "DHCP",
      "NAT",
      "Ports and Protocols",
      "DNS Records",
      "TTL",
      "Cloud Networking",
      "Cloud Models",
      "NFV",
      "VPC",
      "SaaS",
      "IaaS",
      "PaaS"
    ]
  },
  {
    id: "NETWORK_IMPLEMENTATION",
    name: "Network Implementation",
    weight: 20,
    focus: "Switching, routing, wireless, cabling, infrastructure services, and secure implementation.",
    topics: [
      "Networking Devices",
      "Routers",
      "Switches",
      "Firewalls",
      "Load Balancers",
      "Proxies",
      "NAS",
      "SAN",
      "Access Points",
      "Wireless LAN Controllers",
      "VLANs",
      "Trunking",
      "STP",
      "Wireless Networking",
      "Routing Protocols",
      "Cabling",
      "Fiber Optics",
      "Ethernet Standards",
      "CDN",
      "Security Groups",
      "ACLs",
      "DHCP Configuration"
    ]
  },
  {
    id: "NETWORK_OPERATIONS",
    name: "Network Operations",
    weight: 19,
    focus: "Monitoring, availability, recovery, performance, logging, and operational visibility.",
    topics: [
      "SNMP",
      "Syslog",
      "QoS",
      "Disaster Recovery",
      "Redundancy",
      "Monitoring",
      "SIEM",
      "Logging",
      "Performance Issues",
      "Log Analysis",
      "Network Diagram Questions"
    ]
  },
  {
    id: "NETWORK_SECURITY",
    name: "Network Security",
    weight: 14,
    focus: "Threats, controls, authentication, segmentation, VPN, wireless security, and secure access.",
    topics: [
      "IDS/IPS",
      "VPN",
      "Network Security",
      "Authentication",
      "Malware",
      "Social Engineering",
      "DoS Attacks",
      "VPN Technologies",
      "Wireless Encryption",
      "Firewall ACLs"
    ]
  },
  {
    id: "NETWORK_TROUBLESHOOTING",
    name: "Network Troubleshooting",
    weight: 24,
    focus: "Diagnosing connectivity, name resolution, routing, switching, ACL, wireless, and CLI issues.",
    topics: [
      "Troubleshooting",
      "CLI Networking Commands",
      "PBQ Labs",
      "Troubleshooting Labs",
      "CLI-based networking tasks",
      "Subnetting Problems",
      "DNS Troubleshooting",
      "Routing Table Troubleshooting",
      "VLAN Mismatch",
      "Firewall Logs"
    ]
  }
];

export const ALL_TOPICS = Array.from(new Set(DOMAINS.flatMap((domain) => domain.topics)));

export const OSI_LAYERS = [
  { layer: 1, name: "Physical", examCue: "Signaling, cabling, connectors, loopback tests, bad punch-downs." },
  { layer: 2, name: "Data Link", examCue: "Ethernet frames, MAC addresses, switching, VLANs, STP, access points as bridges." },
  { layer: 3, name: "Network", examCue: "IP addressing, routing, fragmentation, routers, layer 3 switches." },
  { layer: 4, name: "Transport", examCue: "TCP, UDP, ports, reliability, flow control, connection state." },
  { layer: 5, name: "Session", examCue: "Communication management, start/stop/restart, tunnels." },
  { layer: 6, name: "Presentation", examCue: "Character encoding and application encryption such as SSL/TLS." },
  { layer: 7, name: "Application", examCue: "User-facing services such as HTTP, FTP, DNS, POP3, SMTP, SMB, LDAP." }
] as const;

export const DEVICE_REFERENCES = [
  { name: "Router", layer: "Layer 3", cue: "Routes traffic between IP subnets and often connects LAN, WAN, copper, and fiber networks." },
  { name: "Switch", layer: "Layer 2", cue: "Forwards frames using MAC addresses, often implemented with ASICs, may support PoE or multilayer routing." },
  { name: "Firewall", layer: "Layer 3-7", cue: "Filters by address, port, and application; often handles VPN, NAT, and ingress/egress control." },
  { name: "IDS", layer: "Monitoring", cue: "Detects suspicious traffic and alerts without blocking by default." },
  { name: "IPS", layer: "Inline prevention", cue: "Stops detected intrusions before they enter or move through the network." },
  { name: "Load Balancer", layer: "Layer 4-7", cue: "Distributes client load, can provide SSL offload, TCP offload, caching, prioritization, and content switching." },
  { name: "Proxy", layer: "Application", cue: "Requests resources on behalf of users for caching, access control, URL filtering, or content scanning." },
  { name: "NAS", layer: "Storage", cue: "Network attached storage with file-level access." },
  { name: "SAN", layer: "Storage", cue: "Storage area network with block-level access, often isolated and high bandwidth." },
  { name: "Access Point", layer: "Layer 2", cue: "Bridges wireless clients onto the wired network; not the same thing as a wireless router." },
  { name: "Wireless LAN Controller", layer: "Management", cue: "Centralizes access point configuration, deployment, monitoring, and reporting." }
] as const;

export const PROTOCOL_REFERENCES = [
  { name: "FTP", ports: ["tcp/20", "tcp/21"], transport: "TCP", purpose: "File transfer; active mode data on 20 and control on 21." },
  { name: "SSH", ports: ["tcp/22"], transport: "TCP", purpose: "Encrypted console login and secure administration; also used by SFTP." },
  { name: "SFTP", ports: ["tcp/22"], transport: "TCP", purpose: "Encrypted file transfer using SSH." },
  { name: "Telnet", ports: ["tcp/23"], transport: "TCP", purpose: "Clear-text remote console access." },
  { name: "SMTP", ports: ["tcp/25"], transport: "TCP", purpose: "Server-to-server email transfer without enforced encryption." },
  { name: "SMTPS/Submission", ports: ["tcp/587"], transport: "TCP", purpose: "Client mail submission using TLS encryption." },
  { name: "DNS", ports: ["udp/53", "tcp/53"], transport: "UDP/TCP", purpose: "Name resolution; TCP may be used for large transfers." },
  { name: "DHCP", ports: ["udp/67", "udp/68"], transport: "UDP", purpose: "Dynamic IP address, subnet mask, gateway, and option assignment." },
  { name: "TFTP", ports: ["udp/69"], transport: "UDP", purpose: "Simple unauthenticated file transfer for bootstrapping and device files." },
  { name: "HTTP", ports: ["tcp/80"], transport: "TCP", purpose: "Clear-text web communication." },
  { name: "HTTPS", ports: ["tcp/443"], transport: "TCP", purpose: "Encrypted web communication using SSL/TLS." },
  { name: "NTP", ports: ["udp/123"], transport: "UDP", purpose: "Network time synchronization for logs, authentication, and troubleshooting." },
  { name: "SNMP", ports: ["udp/161"], transport: "UDP", purpose: "Network device statistics and management polling." },
  { name: "SNMP Trap", ports: ["udp/162"], transport: "UDP", purpose: "Alerts and notifications sent by network devices." },
  { name: "LDAP", ports: ["tcp/389"], transport: "TCP", purpose: "Directory queries and updates." },
  { name: "LDAPS", ports: ["tcp/636"], transport: "TCP", purpose: "LDAP over SSL/TLS." },
  { name: "SMB", ports: ["tcp/445"], transport: "TCP", purpose: "Windows file and printer sharing." },
  { name: "Syslog", ports: ["udp/514"], transport: "UDP", purpose: "Centralized logging to collectors or SIEM platforms." },
  { name: "MS-SQL", ports: ["tcp/1433"], transport: "TCP", purpose: "Microsoft SQL Server database connectivity." },
  { name: "RDP", ports: ["tcp/3389"], transport: "TCP", purpose: "Graphical remote desktop access." },
  { name: "SIP", ports: ["tcp/5060", "tcp/5061"], transport: "TCP", purpose: "Voice over IP signaling." }
] as const;

export function getDomainByName(name: string) {
  return DOMAINS.find((domain) => domain.name === name || domain.id === name) ?? DOMAINS[0];
}

export function getDomainForTopic(topic: string) {
  return DOMAINS.find((domain) => domain.topics.includes(topic)) ?? DOMAINS[0];
}

export function allocateDomainCounts(totalQuestions: number = EXAM_BLUEPRINT.totalQuestions) {
  const raw = DOMAINS.map((domain) => ({
    ...domain,
    exact: (domain.weight / 100) * totalQuestions
  }));
  const floors = raw.map((domain) => ({
    id: domain.id,
    name: domain.name,
    weight: domain.weight,
    count: Math.floor(domain.exact),
    remainder: domain.exact - Math.floor(domain.exact)
  }));
  let remaining = totalQuestions - floors.reduce((sum, domain) => sum + domain.count, 0);
  floors
    .sort((a, b) => b.remainder - a.remainder)
    .forEach((domain) => {
      if (remaining > 0) {
        domain.count += 1;
        remaining -= 1;
      }
    });
  return floors.sort((a, b) => DOMAINS.findIndex((domain) => domain.id === a.id) - DOMAINS.findIndex((domain) => domain.id === b.id));
}
