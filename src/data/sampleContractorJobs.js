export const defaultContractorProfile = {
  id: "contractor-1",
  name: "Ramesh Sharma (रमेश शर्मा)",
  company: "Sharma Construction & Renovation Co.",
  phone: "+91 98765 43210",
  location: "Kanpur (कानपुर)",
  verified: true,
  rating: 4.8,
  totalJobsPosted: 14,
  activeJobsCount: 2,
  totalHired: 140
};

export const sampleContractorJobs = [
  {
    id: "cjob-101",
    contractorId: "contractor-1",
    contractorName: "Ramesh Sharma Contractor",
    title: "Rajmistri & Labour for 2-Storey House",
    location: "Kalyanpur, Kanpur",
    city: "Kanpur",
    distance: 2.1,
    status: "Active", // "Active" | "Filled" | "Expired"
    statusHi: "सक्रिय (Active)",
    createdAt: "2026-11-28",
    createdAtFormatted: "कल (Yesterday)",
    startDate: "Tomorrow (कल से)",
    paymentType: "Daily Cash (रोजाना नकद)",
    duration: "15 Days (15 दिन)",
    workers: [
      {
        skill: "Rajmistri",
        skillLabel: "राजमिस्त्री (Mason)",
        quantity: 2,
        dailyWage: 800,
        hired: 1
      },
      {
        skill: "Labour",
        skillLabel: "मजदूर (Labour)",
        quantity: 4,
        dailyWage: 550,
        hired: 2
      }
    ],
    totalWorkersRequired: 6,
    totalWorkersHired: 3,
    applicationsCount: 7,
    workDescription: "2-storey house brickwork and plastering. Standard 8-hour shift. Tea provided.",
    workDescriptionHi: "2 मंजिला मकान की ईंट की जुड़ाई और प्लास्टर का काम। 8 घंटे की ड्यूटी। चाय का ब्रेक मिलेगा।",
    applications: [
      {
        id: "app-c-1",
        workerName: "Santosh Kumar",
        skill: "Rajmistri",
        phone: "+91 98765 12345",
        experience: "8 साल",
        status: "Accepted",
        appliedAt: "2 घंटे पहले"
      },
      {
        id: "app-c-2",
        workerName: "Rakesh Verma",
        skill: "Labour",
        phone: "+91 98111 22334",
        experience: "3 साल",
        status: "Pending",
        appliedAt: "5 घंटे पहले"
      },
      {
        id: "app-c-3",
        workerName: "Dinesh Yadav",
        skill: "Labour",
        phone: "+91 98222 33445",
        experience: "4 साल",
        status: "Pending",
        appliedAt: "कल"
      },
      {
        id: "app-c-4",
        workerName: "Amit Chaurasia",
        skill: "Rajmistri",
        phone: "+91 98333 44556",
        experience: "6 साल",
        status: "Pending",
        appliedAt: "1 दिन पहले"
      },
      {
        id: "app-c-5",
        workerName: "Sonu Singh",
        skill: "Labour",
        phone: "+91 98444 55667",
        experience: "2 साल",
        status: "Pending",
        appliedAt: "1 दिन पहले"
      },
      {
        id: "app-c-6",
        workerName: "Manoj Kushwaha",
        skill: "Labour",
        phone: "+91 98555 66778",
        experience: "5 साल",
        status: "Pending",
        appliedAt: "2 दिन पहले"
      },
      {
        id: "app-c-7",
        workerName: "Rajesh Prajapati",
        skill: "Rajmistri",
        phone: "+91 98666 77889",
        experience: "7 साल",
        status: "Accepted",
        appliedAt: "2 दिन पहले"
      }
    ]
  },
  {
    id: "cjob-102",
    contractorId: "contractor-1",
    contractorName: "Ramesh Sharma Contractor",
    title: "Electrician for Showroom Conduit Wiring",
    location: "Civil Lines, Kanpur",
    city: "Kanpur",
    distance: 4.8,
    status: "Active",
    statusHi: "सक्रिय (Active)",
    createdAt: "2026-11-27",
    createdAtFormatted: "2 दिन पहले",
    startDate: "In 2 Days (2 दिन में)",
    paymentType: "Daily (रोजाना)",
    duration: "4 Days (4 दिन)",
    workers: [
      {
        skill: "Electrician",
        skillLabel: "इलेक्ट्रीशियन (Electrician)",
        quantity: 2,
        dailyWage: 850,
        hired: 0
      }
    ],
    totalWorkersRequired: 2,
    totalWorkersHired: 0,
    applicationsCount: 4,
    workDescription: "Conduit piping wiring and MCB fitting in showroom.",
    workDescriptionHi: "शोरूम में वायरिंग और एमसीबी बॉक्स लगाने का काम।",
    applications: [
      {
        id: "app-c-8",
        workerName: "Mohan Lal",
        skill: "Electrician",
        phone: "+91 97777 88899",
        experience: "5 साल",
        status: "Pending",
        appliedAt: "1 दिन पहले"
      },
      {
        id: "app-c-9",
        workerName: "Vikas Sharma",
        skill: "Electrician",
        phone: "+91 97111 22334",
        experience: "4 साल",
        status: "Pending",
        appliedAt: "1 दिन पहले"
      },
      {
        id: "app-c-10",
        workerName: "Sunil Kumar",
        skill: "Electrician",
        phone: "+91 97222 33445",
        experience: "6 साल",
        status: "Accepted",
        appliedAt: "2 दिन पहले"
      },
      {
        id: "app-c-11",
        workerName: "Pradeep Maurya",
        skill: "Electrician",
        phone: "+91 97333 44556",
        experience: "3 साल",
        status: "Pending",
        appliedAt: "2 दिन पहले"
      }
    ]
  },
  {
    id: "cjob-103",
    contractorId: "contractor-1",
    contractorName: "Ramesh Sharma Contractor",
    title: "Tiles Mason & Helpers (काम पूरा हुआ)",
    location: "Kakadeo, Kanpur",
    city: "Kanpur",
    distance: 3.5,
    status: "Filled",
    statusHi: "पूरा हुआ (Filled)",
    createdAt: "2026-11-20",
    createdAtFormatted: "1 हफ्ता पहले",
    startDate: "Past (काम पूरा हुआ)",
    paymentType: "Daily Cash",
    duration: "6 Days",
    workers: [
      {
        skill: "Rajmistri",
        skillLabel: "राजमिस्त्री (Mason)",
        quantity: 2,
        dailyWage: 800,
        hired: 2
      }
    ],
    totalWorkersRequired: 2,
    totalWorkersHired: 2,
    applicationsCount: 8,
    workDescription: "Tiles fitting in 3 apartments.",
    workDescriptionHi: "अपार्टमेंट में टाइल्स फिटिंग का काम।",
    applications: []
  }
];
