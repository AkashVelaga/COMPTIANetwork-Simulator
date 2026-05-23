import type { Difficulty, QuestionType } from "@prisma/client";

export type SeedQuestion = {
  domain: string;
  topic: string;
  type: QuestionType;
  difficulty: Difficulty;
  stem: string;
  scenario?: string;
  commandOutput?: string;
  diagram?: Record<string, unknown>;
  options: unknown;
  correctAnswer: unknown;
  explanation: {
    correct: string;
    wrong: Record<string, string>;
    protocolDetails?: string;
    osiLayer?: string;
    examTip: string;
    realWorldExample: string;
  };
  pbqConfig?: Record<string, unknown>;
  tags: string[];
};

export const seedQuestions: SeedQuestion[] = [
  {
    domain: "Networking Concepts",
    topic: "Ports and Protocols",
    type: "MULTIPLE_CHOICE",
    difficulty: "CERTIFICATION",
    stem: "A network technician must securely administer a Linux router over an untrusted management network. Which protocol and port should be permitted through the firewall?",
    options: [
      { id: "A", text: "Telnet over TCP 23" },
      { id: "B", text: "SSH over TCP 22" },
      { id: "C", text: "RDP over TCP 3389" },
      { id: "D", text: "SNMP over UDP 161" }
    ],
    correctAnswer: "B",
    explanation: {
      correct: "SSH uses TCP port 22 and provides encrypted remote administration.",
      wrong: {
        A: "Telnet uses TCP 23 but transmits credentials and session data in clear text.",
        C: "RDP uses TCP 3389 and is typically used for Windows graphical remote access, not Linux router administration.",
        D: "SNMP uses UDP 161 for monitoring and management polling, not secure interactive administration."
      },
      protocolDetails: "SSH: TCP/22. Telnet: TCP/23. RDP: TCP/3389. SNMP: UDP/161.",
      osiLayer: "Application layer service using TCP transport.",
      examTip: "When a question says secure remote administration, think SSH unless a vendor-specific management plane is described.",
      realWorldExample: "An enterprise jump host commonly permits TCP/22 to network devices while blocking Telnet."
    },
    tags: ["ssh", "ports", "secure-management"]
  },
  {
    domain: "Network Troubleshooting",
    topic: "Subnetting",
    type: "SUBNETTING",
    difficulty: "CERTIFICATION",
    stem: "A server is configured with IP address 192.168.40.77/28. Which subnet contains this host?",
    options: [
      { id: "A", text: "192.168.40.64/28, usable 192.168.40.65-192.168.40.78" },
      { id: "B", text: "192.168.40.72/28, usable 192.168.40.73-192.168.40.86" },
      { id: "C", text: "192.168.40.76/28, usable 192.168.40.77-192.168.40.90" },
      { id: "D", text: "192.168.40.80/28, usable 192.168.40.81-192.168.40.94" }
    ],
    correctAnswer: "A",
    explanation: {
      correct: "/28 has a block size of 16 in the last octet. 77 falls in the 64-79 range, with network 64 and broadcast 79.",
      wrong: {
        B: "A /28 subnet boundary cannot begin at 72 because /28 increments by 16.",
        C: "76 is not a valid /28 network boundary.",
        D: "80/28 is the next subnet after the one containing 77."
      },
      protocolDetails: "CIDR /28 equals 255.255.255.240 and supports 14 usable host addresses.",
      osiLayer: "Network layer addressing.",
      examTip: "Use the magic number method: 256 - 240 = 16, then find the nearest lower multiple of 16.",
      realWorldExample: "Small server VLANs often use /28 blocks for isolated management networks."
    },
    tags: ["subnetting", "cidr", "ipv4"]
  },
  {
    domain: "Network Implementation",
    topic: "VLANs",
    type: "SCENARIO",
    difficulty: "CERTIFICATION",
    stem: "Users in VLAN 30 cannot reach the default gateway after a new access switch was installed. VLANs 10 and 20 work. What is the most likely cause?",
    scenario: "The uplink between the access switch and distribution switch is configured as an 802.1Q trunk. The distribution switch has SVIs for VLANs 10, 20, and 30.",
    commandOutput: "Access-SW# show interfaces trunk\nPort        Mode         Encapsulation  Status        Native vlan\nGi1/0/48    on           802.1q         trunking      1\n\nPort        Vlans allowed on trunk\nGi1/0/48    10,20",
    options: [
      { id: "A", text: "The native VLAN must be changed to VLAN 30" },
      { id: "B", text: "VLAN 30 is missing from the allowed VLAN list on the trunk" },
      { id: "C", text: "STP is blocking all VLANs on the uplink" },
      { id: "D", text: "The distribution switch needs a static route to VLAN 30" }
    ],
    correctAnswer: "B",
    explanation: {
      correct: "The trunk only allows VLANs 10 and 20, so frames for VLAN 30 are not carried across the uplink.",
      wrong: {
        A: "The native VLAN handles untagged traffic; changing it to 30 does not correctly carry tagged VLAN 30 traffic.",
        C: "VLANs 10 and 20 are working, so the trunk is not universally blocked.",
        D: "An SVI on the distribution switch provides inter-VLAN routing for directly connected VLANs; the issue is Layer 2 trunk transport."
      },
      protocolDetails: "802.1Q tags Ethernet frames so multiple VLANs can traverse one trunk link.",
      osiLayer: "Data Link layer switching and tagging.",
      examTip: "For one broken VLAN on a trunk, check allowed VLANs, native VLAN mismatch, and VLAN existence before routing.",
      realWorldExample: "A change window often adds a new user VLAN but forgets to update allowed VLAN lists on uplinks."
    },
    tags: ["vlan", "trunking", "802.1q"]
  },
  {
    domain: "Network Security",
    topic: "Wireless Encryption",
    type: "MULTIPLE_CHOICE",
    difficulty: "CERTIFICATION",
    stem: "A company is replacing a shared Wi-Fi passphrase with per-user authentication backed by RADIUS. Which wireless security option best meets the requirement?",
    options: [
      { id: "A", text: "WPA2-Personal with AES" },
      { id: "B", text: "WPA3-Enterprise using 802.1X" },
      { id: "C", text: "WEP with rotating keys" },
      { id: "D", text: "Open SSID with captive portal only" }
    ],
    correctAnswer: "B",
    explanation: {
      correct: "WPA3-Enterprise uses 802.1X/EAP with a RADIUS backend for per-user authentication.",
      wrong: {
        A: "WPA2-Personal uses a shared pre-shared key, not per-user enterprise authentication.",
        C: "WEP is deprecated and cryptographically weak.",
        D: "A captive portal does not provide equivalent Layer 2 wireless encryption and identity enforcement."
      },
      protocolDetails: "802.1X provides port-based network access control; RADIUS commonly uses UDP 1812/1813.",
      osiLayer: "Data Link access control with authentication services at higher layers.",
      examTip: "Enterprise wireless means 802.1X and RADIUS; Personal means a shared passphrase.",
      realWorldExample: "Universities use WPA-Enterprise so disabled accounts immediately lose Wi-Fi access."
    },
    tags: ["wireless", "radius", "802.1x"]
  },
  {
    domain: "Network Operations",
    topic: "Syslog",
    type: "LOG_ANALYSIS",
    difficulty: "CERTIFICATION",
    stem: "A technician reviews the following log during a connectivity outage. What should be investigated first?",
    commandOutput: "May 23 10:14:02 dist-sw1 %SPANTREE-2-BLOCK_BPDUGUARD: Received BPDU on PortFast enabled port Gi1/0/12. Disabling interface.\nMay 23 10:14:02 dist-sw1 %PM-4-ERR_DISABLE: bpduguard error detected on Gi1/0/12, putting Gi1/0/12 in err-disable state",
    options: [
      { id: "A", text: "A rogue or misconnected switch on an access port" },
      { id: "B", text: "An expired DHCP lease on the endpoint" },
      { id: "C", text: "A DNS zone transfer failure" },
      { id: "D", text: "An incorrect SNMP community string" }
    ],
    correctAnswer: "A",
    explanation: {
      correct: "BPDU Guard disabled a PortFast access port after receiving a BPDU, which commonly indicates another switch was connected where an endpoint was expected.",
      wrong: {
        B: "DHCP lease issues would not trigger BPDU Guard or err-disable logs.",
        C: "DNS zone transfers are unrelated to Spanning Tree BPDUs.",
        D: "SNMP community strings affect monitoring access, not switch port shutdown by BPDU Guard."
      },
      protocolDetails: "STP uses BPDUs to prevent Layer 2 loops. BPDU Guard protects access ports.",
      osiLayer: "Data Link layer loop prevention.",
      examTip: "Err-disable plus BPDU Guard points to an STP protection event, not an IP addressing issue.",
      realWorldExample: "A user plugs in a small unmanaged switch, causing an access port to be shut down by policy."
    },
    tags: ["syslog", "stp", "bpdu-guard"]
  },
  {
    domain: "Network Security",
    topic: "ACLs",
    type: "PBQ",
    difficulty: "HARD_PBQ",
    stem: "Configure the firewall ACL so branch users can browse the web and resolve DNS, while blocking insecure remote access to the server VLAN.",
    scenario: "Source branch subnet: 10.20.30.0/24. Server VLAN: 10.50.10.0/24. DNS resolver: 10.50.10.53. Internet: any destination.",
    options: [],
    correctAnswer: {
      allow: ["10.20.30.0/24 -> any tcp/443", "10.20.30.0/24 -> any tcp/80", "10.20.30.0/24 -> 10.50.10.53 udp/53"],
      deny: ["10.20.30.0/24 -> 10.50.10.0/24 tcp/23"],
      implicitDeny: true
    },
    explanation: {
      correct: "The ACL permits HTTPS, HTTP, and DNS while explicitly denying Telnet to the server VLAN. The implicit deny handles anything not allowed.",
      wrong: {
        "allow telnet": "Telnet is insecure and should not be allowed to the server VLAN.",
        "deny dns": "Blocking DNS would prevent users from resolving names.",
        "allow any any": "A broad allow defeats the least-privilege requirement."
      },
      protocolDetails: "HTTPS TCP/443, HTTP TCP/80, DNS UDP/53, Telnet TCP/23.",
      osiLayer: "Network and transport filtering based on IP addresses and ports.",
      examTip: "PBQ ACL tasks reward order, specificity, and remembering the implicit deny.",
      realWorldExample: "Branch firewall policies usually permit business traffic out while limiting lateral movement into internal server networks."
    },
    pbqConfig: {
      labType: "ACL_BUILDER",
      rules: [
        { action: "allow", source: "10.20.30.0/24", destination: "any", protocol: "tcp", port: "443" },
        { action: "allow", source: "10.20.30.0/24", destination: "any", protocol: "tcp", port: "80" },
        { action: "allow", source: "10.20.30.0/24", destination: "10.50.10.53", protocol: "udp", port: "53" },
        { action: "deny", source: "10.20.30.0/24", destination: "10.50.10.0/24", protocol: "tcp", port: "23" }
      ]
    },
    tags: ["pbq", "acl", "firewall", "ports"]
  },
  {
    domain: "Network Troubleshooting",
    topic: "CLI Networking Commands",
    type: "CLI_SIMULATION",
    difficulty: "CERTIFICATION",
    stem: "A Windows client cannot reach intranet.example.com by name, but it can ping 10.10.20.15. Which command should be run first to test name resolution?",
    options: [
      { id: "A", text: "arp -a" },
      { id: "B", text: "netstat -ano" },
      { id: "C", text: "nslookup intranet.example.com" },
      { id: "D", text: "route print" }
    ],
    correctAnswer: "C",
    explanation: {
      correct: "nslookup directly queries DNS and confirms whether the name resolves to the expected IP address.",
      wrong: {
        A: "arp -a displays local Layer 2 neighbor mappings and does not test DNS.",
        B: "netstat displays sockets and listening ports, not DNS resolution results.",
        D: "route print displays routing table entries; routing is less likely if the host is reachable by IP."
      },
      protocolDetails: "DNS typically uses UDP/53 for queries and TCP/53 for zone transfers or large responses.",
      osiLayer: "Application layer name resolution.",
      examTip: "If IP works but name fails, investigate DNS before routing or switching.",
      realWorldExample: "A stale DNS record can break an application even when network reachability to the server remains healthy."
    },
    tags: ["cli", "dns", "nslookup"]
  },
  {
    domain: "Network Implementation",
    topic: "Routing Protocols",
    type: "MULTIPLE_RESPONSE",
    difficulty: "CERTIFICATION",
    stem: "Which TWO characteristics are associated with OSPF in an enterprise network?",
    options: [
      { id: "A", text: "Uses link-state advertisements" },
      { id: "B", text: "Uses hop count as its only metric" },
      { id: "C", text: "Supports areas for hierarchical design" },
      { id: "D", text: "Is a proprietary Cisco-only protocol" },
      { id: "E", text: "Uses TCP port 179 for neighbor sessions" }
    ],
    correctAnswer: ["A", "C"],
    explanation: {
      correct: "OSPF is a link-state routing protocol that supports areas to scale enterprise routing domains.",
      wrong: {
        B: "RIP uses hop count as its metric; OSPF uses cost.",
        D: "OSPF is an open standard, unlike EIGRP's original Cisco-specific history.",
        E: "BGP uses TCP 179; OSPF runs directly over IP protocol 89."
      },
      protocolDetails: "OSPF uses IP protocol 89 and forms adjacencies with neighbors.",
      osiLayer: "Network layer routing.",
      examTip: "Associate OSPF with link-state, cost, areas, and fast convergence.",
      realWorldExample: "Large campuses often use OSPF area 0 as a backbone with additional areas for buildings or regions."
    },
    tags: ["routing", "ospf", "multiple-response"]
  },
  {
    domain: "Network Operations",
    topic: "QoS",
    type: "SCENARIO",
    difficulty: "CERTIFICATION",
    stem: "Video meetings become choppy whenever large file transfers run. Which control should the network team implement?",
    options: [
      { id: "A", text: "QoS classification and prioritization for real-time traffic" },
      { id: "B", text: "Static ARP entries for all conferencing clients" },
      { id: "C", text: "A larger DHCP scope" },
      { id: "D", text: "Disable STP on access switches" }
    ],
    correctAnswer: "A",
    explanation: {
      correct: "QoS can classify voice/video traffic and prioritize it over bulk transfers to reduce latency, jitter, and packet loss.",
      wrong: {
        B: "Static ARP does not solve congestion or jitter.",
        C: "DHCP scope size affects address availability, not traffic prioritization.",
        D: "Disabling STP can create loops and outages."
      },
      protocolDetails: "QoS commonly uses DSCP markings and queueing policies.",
      osiLayer: "Works across Layer 2/Layer 3 markings and device queueing behavior.",
      examTip: "Choppy real-time apps under congestion usually point to QoS, bandwidth, or duplex issues.",
      realWorldExample: "WAN routers often reserve priority queues for voice and video traffic."
    },
    tags: ["qos", "performance", "jitter"]
  },
  {
    domain: "Networking Concepts",
    topic: "DNS Records",
    type: "MATCHING",
    difficulty: "INTERMEDIATE",
    stem: "Match each DNS record type to its purpose.",
    options: {
      prompts: ["A", "MX", "CNAME", "TXT"],
      choices: ["Maps a name to an IPv4 address", "Identifies mail exchangers", "Creates an alias to another name", "Stores text such as SPF or verification values"]
    },
    correctAnswer: {
      A: "Maps a name to an IPv4 address",
      MX: "Identifies mail exchangers",
      CNAME: "Creates an alias to another name",
      TXT: "Stores text such as SPF or verification values"
    },
    explanation: {
      correct: "A, MX, CNAME, and TXT records solve different DNS lookup needs.",
      wrong: {
        AAAA: "AAAA maps names to IPv6 addresses, not IPv4.",
        PTR: "PTR performs reverse DNS lookups.",
        SRV: "SRV identifies services by name, protocol, and port."
      },
      protocolDetails: "DNS uses UDP/53 for common queries and TCP/53 when needed.",
      osiLayer: "Application layer.",
      examTip: "Know A/AAAA, CNAME, MX, TXT, PTR, NS, and SRV cold for Network+.",
      realWorldExample: "A SaaS vendor may ask you to create TXT records for domain ownership and MX records for mail routing."
    },
    tags: ["dns", "records", "matching"]
  },
  {
    domain: "Network Troubleshooting",
    topic: "Routing Table Troubleshooting",
    type: "TROUBLESHOOTING_LAB",
    difficulty: "HARD_PBQ",
    stem: "A branch router can reach local VLANs but cannot reach the internet. Diagnose the most likely routing issue.",
    commandOutput: "Branch-RTR# show ip route\nC 10.40.10.0/24 is directly connected, Gi0/0\nC 10.40.20.0/24 is directly connected, Gi0/1\nO 10.0.0.0/8 [110/20] via 172.16.1.1, Gi0/2\n\nBranch-RTR# ping 8.8.8.8\n.....\nSuccess rate is 0 percent",
    options: [
      { id: "A", text: "No default route exists for internet-bound traffic" },
      { id: "B", text: "The local VLAN interfaces are administratively down" },
      { id: "C", text: "OSPF has learned too many routes" },
      { id: "D", text: "DNS is returning the wrong A record for 8.8.8.8" }
    ],
    correctAnswer: "A",
    explanation: {
      correct: "The routing table has connected routes and an OSPF internal route, but no 0.0.0.0/0 default route.",
      wrong: {
        B: "The connected routes are present, indicating local VLAN interfaces are up.",
        C: "Only one OSPF route is shown and route count is not the issue.",
        D: "8.8.8.8 is an IP address, so DNS is not involved in that ping."
      },
      protocolDetails: "A default route is 0.0.0.0/0 for IPv4 and ::/0 for IPv6.",
      osiLayer: "Network layer forwarding.",
      examTip: "When only off-net or internet traffic fails, check the default gateway/default route.",
      realWorldExample: "A branch router often needs a static default route to an ISP CPE or firewall."
    },
    tags: ["routing", "default-route", "troubleshooting"]
  },
  {
    domain: "Network Security",
    topic: "DoS Attacks",
    type: "LOG_ANALYSIS",
    difficulty: "CERTIFICATION",
    stem: "A firewall shows thousands of half-open TCP sessions to a web server. Which attack is most consistent with this pattern?",
    commandOutput: "FW deny/alert: src=multiple dst=10.10.10.50 dpt=443 flags=SYN conn_state=SYN_SENT count=48219 interval=60s",
    options: [
      { id: "A", text: "SYN flood" },
      { id: "B", text: "ARP poisoning" },
      { id: "C", text: "DNS zone transfer" },
      { id: "D", text: "Evil twin AP" }
    ],
    correctAnswer: "A",
    explanation: {
      correct: "A SYN flood attempts to exhaust server or firewall state tables using many incomplete TCP handshakes.",
      wrong: {
        B: "ARP poisoning targets Layer 2 address resolution on a LAN.",
        C: "A DNS zone transfer copies DNS zone data and does not create TCP SYN floods to HTTPS.",
        D: "An evil twin AP is a wireless rogue access point attack."
      },
      protocolDetails: "TCP begins with SYN, SYN-ACK, ACK. HTTPS commonly uses TCP/443.",
      osiLayer: "Transport layer attack against TCP state handling.",
      examTip: "Half-open TCP sessions plus high SYN counts point directly to SYN flood.",
      realWorldExample: "Firewalls mitigate SYN floods with SYN cookies, rate limiting, and upstream DDoS protection."
    },
    tags: ["dos", "firewall-logs", "tcp"]
  },
  {
    domain: "Network Implementation",
    topic: "Cabling",
    type: "DRAG_DROP",
    difficulty: "INTERMEDIATE",
    stem: "Place each media type next to the most appropriate use case.",
    options: {
      draggable: ["Cat 6 copper", "Single-mode fiber", "Multimode fiber", "Direct attach copper"],
      targets: ["Desktop access run", "Long-distance building link", "Shorter data center fiber link", "Short top-of-rack connection"]
    },
    correctAnswer: {
      "Cat 6 copper": "Desktop access run",
      "Single-mode fiber": "Long-distance building link",
      "Multimode fiber": "Shorter data center fiber link",
      "Direct attach copper": "Short top-of-rack connection"
    },
    explanation: {
      correct: "Copper, single-mode fiber, multimode fiber, and DAC each fit different distance and environment constraints.",
      wrong: {
        "single-mode for desktop": "Single-mode is usually unnecessary and costly for ordinary desktop access runs.",
        "cat6 for long-distance": "Copper Ethernet has distance limits that make it poor for long-distance building links.",
        "dac for campus": "DAC is designed for very short connections, commonly inside a rack."
      },
      protocolDetails: "Ethernet media choices depend on standard, speed, distance, and transceiver type.",
      osiLayer: "Physical layer.",
      examTip: "Cable questions often test distance, speed, EMI, and connector/transceiver fit.",
      realWorldExample: "A data center might use DAC within racks, multimode fiber between rows, and single-mode between buildings."
    },
    tags: ["cabling", "fiber", "drag-drop"]
  }
];
