import { Patient, ClinicalTemplate, ReportNode } from '@/types';

// ─── Sample Patients ──────────────────────────────────────────────────────────
export const SAMPLE_PATIENTS: Patient[] = [
  {
    id: 'pat-01',
    name: 'Arthur Pendelton',
    mrn: 'MRN-1092-22',
    age: '62',
    gender: 'Male',
    accessionNumber: 'ACC-55291-AB',
    studyDate: new Date().toISOString().split('T')[0],
    referringPhysician: 'Dr. Sarah Mitchell',
    indication: 'Right upper quadrant abdominal pain, rule out cholecystitis.',
  },
  {
    id: 'pat-02',
    name: 'Elena Rostova',
    mrn: 'MRN-8849-05',
    age: '45',
    gender: 'Female',
    accessionNumber: 'ACC-77103-CD',
    studyDate: new Date().toISOString().split('T')[0],
    referringPhysician: 'Dr. James Whitmore',
    indication: 'Renal colic, rule out urolithiasis.',
  },
  {
    id: 'pat-03',
    name: 'Marcus Dellano',
    mrn: 'MRN-3341-18',
    age: '55',
    gender: 'Male',
    accessionNumber: 'ACC-90217-EF',
    studyDate: new Date().toISOString().split('T')[0],
    referringPhysician: 'Dr. Amira Hassan',
    indication: 'Persistent cough, fever, rule out pneumonia.',
  },
];

// ─── Sample Dictations ────────────────────────────────────────────────────────
export interface SampleDictation {
  id: string;
  label: string;
  transcript: string;
}

export const SAMPLE_DICTATIONS: SampleDictation[] = [
  {
    id: 'dict-01',
    label: 'Normal Abdomen',
    transcript:
      'Liver normal in size and attenuation. No focal lesions. Gallbladder well-distended, no gallstones. Spleen unremarkable at 10 centimeters. Pancreas shows normal parenchymal enhancement. Both kidneys normal, no hydronephrosis. No free fluid. No lymphadenopathy.',
  },
  {
    id: 'dict-02',
    label: 'Renal Calculus',
    transcript:
      'Right kidney shows a 3mm radiopaque calculus in the lower pole. No hydronephrosis or perinephric stranding. Left kidney is normal. No obstructing uropathy. Urinary bladder is normal.',
  },
  {
    id: 'dict-03',
    label: 'Hepatic Steatosis + Cyst',
    transcript:
      'Liver demonstrates diffuse decreased attenuation consistent with hepatic steatosis. A small 8mm simple cyst is noted in segment 6. Gallbladder is unremarkable. Spleen and pancreas are normal. No lymphadenopathy.',
  },
  {
    id: 'dict-04',
    label: 'Normal Chest CT',
    transcript:
      'Lungs are completely clear of focal airspace consolidation. Pleural lines are intact, no effusion. Heart size and mediastinum are within normal limits. No hilar lymphadenopathy. Bones and chest wall unremarkable.',
  },
];

// ─── Default Templates ────────────────────────────────────────────────────────
export const DEFAULT_TEMPLATES: ClinicalTemplate[] = [
  {
    id: 'ct-abdomen-pelvis',
    name: 'CT Abdomen/Pelvis Standard',
    modality: 'CT',
    nodes: [
      { id: 'node-tech', name: 'Technique', text: 'CT abdomen/pelvis performed with oral and intravenous contrast per standard abdominal imaging protocol. Scan delay optimized for portal venous phase.', isNormal: true, isHeader: true, category: 'Technique' },
      { id: 'node-liver', name: 'Liver', text: 'The liver is normal in size and attenuation. No suspicious focal masses or lesions. Non-dilated intrahepatic bile ducts.', isNormal: true, category: 'Findings' },
      { id: 'node-gallbladder', name: 'Gallbladder', text: 'The gallbladder is well-distended with thin wall. No radiopaque gallstones. No pericholecystic fluid or secondary edema.', isNormal: true, category: 'Findings' },
      { id: 'node-spleen', name: 'Spleen', text: 'Spleen is unremarkable and within normal limits of size (diameter measures under 11 cm). Normal enhancement pattern.', isNormal: true, category: 'Findings' },
      { id: 'node-pancreas', name: 'Pancreas', text: 'The pancreas demonstrates normal parenchymal enhancement. No focal masses, ductal dilation, peripancreatic fat stranding, or inflammation.', isNormal: true, category: 'Findings' },
      { id: 'node-kidneys', name: 'Kidneys & Urinar', text: 'Both kidneys are normal and symmetric, showing standard parenchymal thickness. No perinephric fluid, calculi, or hydronephrosis.', isNormal: true, category: 'Findings' },
      { id: 'node-gi', name: 'Gastrointestinal', text: 'The stomach, duodenum, and visualized small bowel are unremarkable in caliber. Normal stool content in colon and rectosigmoid. Appendix is normal.', isNormal: true, category: 'Findings' },
      { id: 'node-pelvis', name: 'Pelvis & Fluid', text: 'Urinary bladder is normal in outline and distension. No pathologic free fluid or collections identified within the pelvis.', isNormal: true, category: 'Findings' },
      { id: 'node-lymph', name: 'Lymph Nodes', text: 'No retroperitoneal or mesenteric lymph node enlargement identified. No suspicious adenopathy.', isNormal: true, category: 'Findings' },
      { id: 'node-imp', name: 'Impression', text: '1. Unremarkable CT abdomen and pelvis. No acute findings.', isNormal: true, isHeader: true, category: 'Impression' },
    ],
  },
  {
    id: 'ct-chest',
    name: 'CT Chest Standard',
    modality: 'CT',
    nodes: [
      { id: 'node-tech', name: 'Technique', text: 'High-resolution helical computed tomography of the thorax was performed from the lung apices through the adrenal glands. Scanning protocol conforms to standard institutional parameters.', isNormal: true, isHeader: true, category: 'Technique' },
      { id: 'node-lungs', name: 'Lungs', text: 'Lungs are completely clear of focal airspace consolidation, pleural lines are intact, and no pulmonary nodules are identified.', isNormal: true, category: 'Findings' },
      { id: 'node-pleura', name: 'Pleura', text: 'No pleural thickening, plaques, pneumothorax, or pleural effusion visualized on either side.', isNormal: true, category: 'Findings' },
      { id: 'node-heart', name: 'Heart', text: 'The cardiac silhouette is within normal limits of size and configuration. Pericardial space is clear.', isNormal: true, category: 'Findings' },
      { id: 'node-mediastinum', name: 'Mediastinum', text: 'No mediastinal or hilar lymphadenopathy is present. Great vessels demonstrate normal caliber, trace calcification.', isNormal: true, category: 'Findings' },
      { id: 'node-airways', name: 'Airways', text: 'Central airways are patent. Trachea midline. No endobronchial lesion identified.', isNormal: true, category: 'Findings' },
      { id: 'node-bones', name: 'Bones & Chest Wall', text: 'Visualized osseous structures are intact without acute fracture or aggressive lytic/blastic lesion. Chest wall soft tissues are unremarkable.', isNormal: true, category: 'Findings' },
      { id: 'node-imp', name: 'Impression', text: '1. Unremarkable CT chest. No acute cardiopulmonary findings.', isNormal: true, isHeader: true, category: 'Impression' },
    ],
  },
  {
    id: 'mri-brain',
    name: 'MRI Brain Protocol',
    modality: 'MRI',
    nodes: [
      { id: 'node-tech', name: 'Technique', text: 'MRI brain performed with standard sequences including T1, T2, FLAIR, DWI, and post-gadolinium T1. No contraindications noted.', isNormal: true, isHeader: true, category: 'Technique' },
      { id: 'node-parenchyma', name: 'Brain Parenchyma', text: 'Normal gray-white matter differentiation. No focal signal abnormality, restricted diffusion, or abnormal enhancement identified.', isNormal: true, category: 'Findings' },
      { id: 'node-ventricles', name: 'Ventricles & Sulci', text: 'Ventricles are normal in size and configuration. Sulci are age-appropriate in caliber. No midline shift.', isNormal: true, category: 'Findings' },
      { id: 'node-extraaxial', name: 'Extra-axial Structures', text: 'No extra-axial fluid collections. No subdural or epidural collections identified. Major intracranial vessels flow voids are preserved.', isNormal: true, category: 'Findings' },
      { id: 'node-vascular', name: 'Vascular Voids', text: 'No vascular flow void abnormality. No aneurysm or AVM identified on standard sequences.', isNormal: true, category: 'Findings' },
      { id: 'node-skull', name: 'Sinuses & Mastoids', text: 'Paranasal sinuses and mastoid air cells are well-pneumatized without mucosal thickening or air-fluid levels.', isNormal: true, category: 'Findings' },
      { id: 'node-imp', name: 'Impression', text: '1. Normal MRI brain study. No acute intracranial abnormalities.', isNormal: true, isHeader: true, category: 'Impression' },
    ],
  },
  {
    id: 'default',
    name: 'General Minimal Scriptor',
    modality: 'General',
    nodes: [
      { id: 'node-tech', name: 'Technique', text: 'Standard radiological technique was performed per institutional protocol.', isNormal: true, isHeader: true, category: 'Technique' },
      { id: 'node-finds', name: 'Findings', text: 'No significant findings identified.', isNormal: true, isHeader: false, category: 'Findings' },
      { id: 'node-imp', name: 'Impression', text: '1. Normal study. No acute pathology identified.', isNormal: true, isHeader: true, category: 'Impression' },
    ],
  },
];
