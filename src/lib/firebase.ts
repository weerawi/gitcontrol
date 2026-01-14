import { initializeApp, getApps } from "firebase/app";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  Timestamp,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDB9dh5zVJNrGwZRcZJqatY_e_P1srdPIc",
  authDomain: "gitcontrol-3d2ed.firebaseapp.com",
  projectId: "gitcontrol-3d2ed",
  storageBucket: "gitcontrol-3d2ed.firebasestorage.app",
  messagingSenderId: "745082733810",
  appId: "1:745082733810:web:291f52fda9c97840287c6b",
  measurementId: "G-2Q97180YJL",
};

// Initialize Firebase only if it hasn't been initialized
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const db = getFirestore(app);

// ==================== Types ====================

export interface Feature {
  id: string;
  text: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaymentHistory {
  id: string;
  amount: number;
  date: Date;
  description: string;
  transactionId?: string;
}

export interface PaymentData {
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  currency: string;
  expiresAt: Date;
  status: "pending" | "partial" | "paid" | "overdue";
  history: PaymentHistory[];
}

export interface Payment {
  id: string;
  amount: number;
  date: Date;
  description: string;
  transactionId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface BranchPaymentSummary {
  owner: string;
  repoId: number;
  repoName: string;
  branchName: string;
  type: "organization" | "personal";
  organizationName?: string;
  totalAmount: number;
  paymentCount: number;
  lastPaymentDate?: Date;
  payments: Payment[];
}

export interface BranchData {
  selected: boolean;
  features: Feature[];
  payments: PaymentData | null;
}

export interface ProjectMetadata {
  owner: string;
  repoId: number;
  repoName: string;
  type: "organization" | "personal";
  organizationName?: string;
  createdAt: Date;
}

export interface SelectedBranch {
  projectKey: string;
  owner: string;
  repoName: string;
  repoId: number;
  branchName: string;
  type: "organization" | "personal";
  organizationName?: string;
  features: Feature[];
  payments: PaymentData | null;
}

// ==================== Helper Functions ====================

export function generateFeatureId(): string {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export function generatePaymentId(): string {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function getProjectKey(owner: string, repoName: string): string {
  return `${owner}_${repoName}`;
}

function getUserProjectPath(userLogin: string, owner: string, repoName: string): string {
  return `users/${userLogin}/projects/${getProjectKey(owner, repoName)}`;
}

function getUserPaymentPath(userLogin: string, owner: string, repoName: string, branchName: string): string {
  return `users/${userLogin}/payments/${getProjectKey(owner, repoName)}/branches/${branchName}/payments`;
}

// ==================== Project Functions ====================

export async function ensureProjectExists(
  userLogin: string,
  owner: string,
  repoId: number,
  repoName: string,
  type: "organization" | "personal",
  organizationName?: string
): Promise<void> {
  const projectPath = getUserProjectPath(userLogin, owner, repoName);
  const projectRef = doc(db, projectPath);
  const projectSnap = await getDoc(projectRef);

  if (!projectSnap.exists()) {
    await setDoc(projectRef, {
      owner,
      repoId,
      repoName,
      type,
      organizationName: organizationName || null,
      userLogin,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
  }
}

// ==================== Branch Feature Functions ====================

// Get branch features
export async function getBranchFeatures(
  userLogin: string,
  owner: string,
  repoId: number,
  repoName: string,
  branchName: string
): Promise<Feature[]> {
  try {
    const projectPath = getUserProjectPath(userLogin, owner, repoName);
    const branchRef = doc(db, projectPath, "branches", branchName);
    const branchSnap = await getDoc(branchRef);

    if (branchSnap.exists()) {
      const data = branchSnap.data();
      interface FirestoreFeature {
        id: string;
        text: string;
        createdAt?: Timestamp;
        updatedAt?: Timestamp;
      }
      return ((data.features || []) as FirestoreFeature[]).map((f) => ({
        ...f,
        createdAt: f.createdAt?.toDate() || new Date(),
        updatedAt: f.updatedAt?.toDate() || new Date(),
      }));
    }
    return [];
  } catch (error) {
    console.error("Error getting branch features:", error);
    return [];
  }
}

// Save branch features
export async function saveBranchFeatures(
  userLogin: string,
  owner: string,
  repoId: number,
  repoName: string,
  branchName: string,
  features: Feature[],
  type: "organization" | "personal",
  organizationName?: string
): Promise<void> {
  try {
    await ensureProjectExists(userLogin, owner, repoId, repoName, type, organizationName);

    const projectPath = getUserProjectPath(userLogin, owner, repoName);
    const branchRef = doc(db, projectPath, "branches", branchName);

    const featuresData = features.map((f) => ({
      ...f,
      createdAt: Timestamp.fromDate(f.createdAt),
      updatedAt: Timestamp.fromDate(f.updatedAt),
    }));

    await setDoc(
      branchRef,
      {
        features: featuresData,
        updatedAt: Timestamp.now(),
      },
      { merge: true }
    );
  } catch (error) {
    console.error("Error saving branch features:", error);
    throw error;
  }
}

// Add a single feature
export async function addBranchFeature(
  userLogin: string,
  owner: string,
  repoId: number,
  repoName: string,
  branchName: string,
  featureText: string,
  type: "organization" | "personal",
  organizationName?: string
): Promise<Feature> {
  try {
    await ensureProjectExists(userLogin, owner, repoId, repoName, type, organizationName);

    const newFeature: Feature = {
      id: generateFeatureId(),
      text: featureText,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const currentFeatures = await getBranchFeatures(userLogin, owner, repoId, repoName, branchName);
    const updatedFeatures = [...currentFeatures, newFeature];

    const projectPath = getUserProjectPath(userLogin, owner, repoName);
    const branchRef = doc(db, projectPath, "branches", branchName);

    const featuresData = updatedFeatures.map((f) => ({
      ...f,
      createdAt: Timestamp.fromDate(f.createdAt),
      updatedAt: Timestamp.fromDate(f.updatedAt),
    }));

    await setDoc(
      branchRef,
      {
        owner,
        repoId,
        repoName,
        branchName,
        features: featuresData,
        updatedAt: Timestamp.now(),
      },
      { merge: true }
    );

    return newFeature;
  } catch (error) {
    console.error("Error adding branch feature:", error);
    throw error;
  }
}

// Update a feature
export async function updateBranchFeature(
  userLogin: string,
  owner: string,
  repoId: number,
  repoName: string,
  branchName: string,
  featureId: string,
  newText: string
): Promise<void> {
  try {
    const currentFeatures = await getBranchFeatures(userLogin, owner, repoId, repoName, branchName);
    const updatedFeatures = currentFeatures.map((f) =>
      f.id === featureId ? { ...f, text: newText, updatedAt: new Date() } : f
    );

    const projectPath = getUserProjectPath(userLogin, owner, repoName);
    const branchRef = doc(db, projectPath, "branches", branchName);

    const featuresData = updatedFeatures.map((f) => ({
      ...f,
      createdAt: Timestamp.fromDate(f.createdAt),
      updatedAt: Timestamp.fromDate(f.updatedAt),
    }));

    await updateDoc(branchRef, {
      features: featuresData,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error("Error updating branch feature:", error);
    throw error;
  }
}

// Delete a feature
export async function deleteBranchFeature(
  userLogin: string,
  owner: string,
  repoId: number,
  repoName: string,
  branchName: string,
  featureId: string
): Promise<void> {
  try {
    const currentFeatures = await getBranchFeatures(userLogin, owner, repoId, repoName, branchName);
    const updatedFeatures = currentFeatures.filter((f) => f.id !== featureId);

    const projectPath = getUserProjectPath(userLogin, owner, repoName);
    const branchRef = doc(db, projectPath, "branches", branchName);

    const featuresData = updatedFeatures.map((f) => ({
      ...f,
      createdAt: Timestamp.fromDate(f.createdAt),
      updatedAt: Timestamp.fromDate(f.updatedAt),
    }));

    await updateDoc(branchRef, {
      features: featuresData,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error("Error deleting branch feature:", error);
    throw error;
  }
}

// ==================== Branch Selection Functions ====================

// Toggle branch selection for payment tracking
export async function toggleBranchSelection(
  userLogin: string,
  owner: string,
  repoId: number,
  repoName: string,
  branchName: string,
  selected: boolean,
  type: "organization" | "personal",
  organizationName?: string
): Promise<void> {
  try {
    console.log('toggleBranchSelection called:', { userLogin, owner, repoId, repoName, branchName, selected, type, organizationName });
    
    await ensureProjectExists(userLogin, owner, repoId, repoName, type, organizationName);

    const projectPath = getUserProjectPath(userLogin, owner, repoName);
    const branchRef = doc(db, projectPath, "branches", branchName);

    console.log('Branch path:', `${projectPath}/branches/${branchName}`);

    // Get existing branch data to preserve features and payments
    const branchSnap = await getDoc(branchRef);
    const existingData = branchSnap.exists() ? branchSnap.data() : {};

    console.log('Existing branch data:', existingData);

    const branchData: Record<string, unknown> = {
      owner,
      repoId,
      repoName,
      branchName,
      selected,
      features: existingData.features || [],
      updatedAt: Timestamp.now(),
    };

    // Preserve payments if they exist
    if (existingData.payments) {
      branchData.payments = existingData.payments;
    }

    // Add createdAt only for new documents
    if (!branchSnap.exists()) {
      branchData.createdAt = Timestamp.now();
    }

    console.log('Saving branch data:', branchData);

    await setDoc(branchRef, branchData, { merge: false });
    
    console.log('Branch selection toggled successfully');
  } catch (error) {
    console.error("Error toggling branch selection:", error);
    throw error;
  }
}

// Get branch selection status
export async function getBranchSelection(
  userLogin: string,
  owner: string,
  repoName: string,
  branchName: string
): Promise<boolean> {
  try {
    const projectPath = getUserProjectPath(userLogin, owner, repoName);
    const branchRef = doc(db, projectPath, "branches", branchName);
    const branchSnap = await getDoc(branchRef);

    if (branchSnap.exists()) {
      return branchSnap.data().selected || false;
    }
    return false;
  } catch (error) {
    console.error("Error getting branch selection:", error);
    return false;
  }
}

// Get all selected branches
export async function getAllSelectedBranches(userLogin: string): Promise<SelectedBranch[]> {
  try {
    console.log('getAllSelectedBranches: Starting for user:', userLogin);
    console.log('getAllSelectedBranches: Query path:', `users/${userLogin}/projects`);
    
    const projectsRef = collection(db, `users/${userLogin}/projects`);
    const projectsSnap = await getDocs(projectsRef);

    console.log('getAllSelectedBranches: Found projects:', projectsSnap.size);
    console.log('getAllSelectedBranches: Project IDs:', projectsSnap.docs.map(d => d.id));

    const selectedBranches: SelectedBranch[] = [];

    for (const projectDoc of projectsSnap.docs) {
      const projectKey = projectDoc.id;
      const projectData = projectDoc.data();
      console.log('getAllSelectedBranches: Checking project:', projectKey);
      console.log('getAllSelectedBranches: Project data:', projectData);
      
      // Get all branches
      const projectPath = `users/${userLogin}/projects/${projectKey}`;
      const branchesRef = collection(db, projectPath, "branches");
      console.log('getAllSelectedBranches: Querying branches at:', `${projectPath}/branches`);
      
      const branchesSnap = await getDocs(branchesRef);

      console.log('getAllSelectedBranches: Found branches in project:', branchesSnap.size);
      console.log('getAllSelectedBranches: Branch IDs:', branchesSnap.docs.map(d => d.id));

      interface FirestoreFeature {
        id: string;
        text: string;
        createdAt?: Timestamp;
        updatedAt?: Timestamp;
      }

      interface FirestorePaymentHistory {
        id: string;
        amount: number;
        date?: Timestamp;
        description: string;
        transactionId?: string;
      }

      interface FirestorePaymentData {
        totalAmount: number;
        paidAmount: number;
        dueAmount: number;
        currency: string;
        expiresAt?: Timestamp;
        status: "pending" | "partial" | "paid" | "overdue";
        history?: FirestorePaymentHistory[];
      }

      for (const branchDoc of branchesSnap.docs) {
        const branchData = branchDoc.data();
        console.log('getAllSelectedBranches: Branch data:', branchDoc.id, branchData);
        
        if (branchData.selected) {
          console.log('getAllSelectedBranches: Branch is selected:', branchDoc.id);
          const features = ((branchData.features || []) as FirestoreFeature[]).map((f) => ({
            ...f,
            createdAt: f.createdAt?.toDate() || new Date(),
            updatedAt: f.updatedAt?.toDate() || new Date(),
          }));

          let payments: PaymentData | null = null;
          if (branchData.payments) {
            const firestorePayments = branchData.payments as FirestorePaymentData;
            payments = {
              ...firestorePayments,
              expiresAt: firestorePayments.expiresAt?.toDate() || new Date(),
              history: ((firestorePayments.history || []) as FirestorePaymentHistory[]).map((h) => ({
                ...h,
                date: h.date?.toDate() || new Date(),
              })),
            };
          }

          selectedBranches.push({
            projectKey,
            owner: projectData.owner,
            repoName: projectData.repoName,
            repoId: projectData.repoId,
            branchName: branchDoc.id,
            type: projectData.type,
            organizationName: projectData.organizationName,
            features,
            payments,
          });
          console.log('getAllSelectedBranches: Added branch to results:', branchDoc.id);
        } else {
          console.log('getAllSelectedBranches: Branch not selected:', branchDoc.id, 'selected value:', branchData.selected);
        }
      }
    }

    console.log('getAllSelectedBranches: Total selected branches:', selectedBranches.length);
    return selectedBranches;
  } catch (error) {
    console.error("Error getting selected branches:", error);
    return [];
  }
}

// ==================== Payment Functions ====================

// Initialize payment for a branch
export async function initializePayment(
  owner: string,
  repoId: number,
  repoName: string,
  branchName: string,
  totalAmount: number,
  currency: string,
  expiresAt: Date
): Promise<void> {
  try {
    const projectKey = getProjectKey(owner, repoName);
    const branchRef = doc(db, "projects", projectKey, "branches", branchName);

    const paymentData: PaymentData = {
      totalAmount,
      paidAmount: 0,
      dueAmount: totalAmount,
      currency,
      expiresAt,
      status: "pending",
      history: [],
    };

    await setDoc(
      branchRef,
      {
        payments: {
          ...paymentData,
          expiresAt: Timestamp.fromDate(expiresAt),
        },
        updatedAt: Timestamp.now(),
      },
      { merge: true }
    );
  } catch (error) {
    console.error("Error initializing payment:", error);
    throw error;
  }
}

// Add payment history
export async function addPaymentHistory(
  owner: string,
  repoId: number,
  repoName: string,
  branchName: string,
  amount: number,
  description: string,
  transactionId?: string
): Promise<void> {
  try {
    const projectKey = getProjectKey(owner, repoName);
    const branchRef = doc(db, "projects", projectKey, "branches", branchName);
    const branchSnap = await getDoc(branchRef);

    if (!branchSnap.exists()) {
      throw new Error("Branch not found");
    }

    const branchData = branchSnap.data();
    const currentPayments = branchData.payments;

    if (!currentPayments) {
      throw new Error("No payment data found for this branch");
    }

    const newHistoryItem: PaymentHistory = {
      id: generatePaymentId(),
      amount,
      date: new Date(),
      description,
      transactionId,
    };

    const newPaidAmount = currentPayments.paidAmount + amount;
    const newDueAmount = currentPayments.totalAmount - newPaidAmount;
    const newStatus = newDueAmount <= 0 ? "paid" : currentPayments.status;

    const history = [
      ...(currentPayments.history || []),
      {
        ...newHistoryItem,
        date: Timestamp.fromDate(newHistoryItem.date),
      },
    ];

    await updateDoc(branchRef, {
      payments: {
        ...currentPayments,
        paidAmount: newPaidAmount,
        dueAmount: newDueAmount,
        status: newStatus,
        history,
      },
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error("Error adding payment history:", error);
    throw error;
  }
}

// Update payment expiration
export async function updatePaymentExpiration(
  owner: string,
  repoId: number,
  repoName: string,
  branchName: string,
  newExpiresAt: Date
): Promise<void> {
  try {
    const projectKey = getProjectKey(owner, repoName);
    const branchRef = doc(db, "projects", projectKey, "branches", branchName);

    await updateDoc(branchRef, {
      "payments.expiresAt": Timestamp.fromDate(newExpiresAt),
      "payments.status": "active",
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error("Error updating payment expiration:", error);
    throw error;
  }
}

// Get payment data for a branch
export async function getBranchPayments(
  owner: string,
  repoId: number,
  repoName: string,
  branchName: string
): Promise<PaymentData | null> {
  try {
    const projectKey = getProjectKey(owner, repoName);
    const branchRef = doc(db, "projects", projectKey, "branches", branchName);
    const branchSnap = await getDoc(branchRef);

    interface FirestorePaymentHistory {
      id: string;
      amount: number;
      date?: Timestamp;
      description: string;
      transactionId?: string;
    }

    interface FirestorePaymentData {
      totalAmount: number;
      paidAmount: number;
      dueAmount: number;
      currency: string;
      expiresAt?: Timestamp;
      status: "pending" | "partial" | "paid" | "overdue";
      history?: FirestorePaymentHistory[];
    }

    if (branchSnap.exists() && branchSnap.data().payments) {
      const payments = branchSnap.data().payments as FirestorePaymentData;
      return {
        ...payments,
        expiresAt: payments.expiresAt?.toDate() || new Date(),
        history: ((payments.history || []) as FirestorePaymentHistory[]).map((h) => ({
          ...h,
          date: h.date?.toDate() || new Date(),
        })),
      };
    }
    return null;
  } catch (error) {
    console.error("Error getting branch payments:", error);
    return null;
  }
}

// ==================== Payment Functions (Separate Collection) ====================

// Add a payment to a branch
export async function addPayment(
  userLogin: string,
  owner: string,
  repoId: number,
  repoName: string,
  branchName: string,
  amount: number,
  description: string,
  transactionId?: string
): Promise<Payment> {
  try {
    const paymentId = generatePaymentId();
    const paymentPath = getUserPaymentPath(userLogin, owner, repoName, branchName);
    const paymentRef = doc(db, paymentPath, paymentId);

    const payment: Payment = {
      id: paymentId,
      amount,
      date: new Date(),
      description,
      transactionId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await setDoc(paymentRef, {
      ...payment,
      date: Timestamp.fromDate(payment.date),
      createdAt: Timestamp.fromDate(payment.createdAt),
      updatedAt: Timestamp.fromDate(payment.updatedAt),
      owner,
      repoId,
      repoName,
      branchName,
    });

    return payment;
  } catch (error) {
    console.error("Error adding payment:", error);
    throw error;
  }
}

// Get all payments for a branch
export async function getBranchPaymentsList(
  userLogin: string,
  owner: string,
  repoName: string,
  branchName: string
): Promise<Payment[]> {
  try {
    const paymentPath = getUserPaymentPath(userLogin, owner, repoName, branchName);
    const paymentsRef = collection(db, paymentPath);
    const paymentsSnap = await getDocs(paymentsRef);

    const payments: Payment[] = [];
    paymentsSnap.forEach((doc) => {
      const data = doc.data();
      payments.push({
        id: doc.id,
        amount: data.amount,
        date: data.date?.toDate() || new Date(),
        description: data.description,
        transactionId: data.transactionId,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
      });
    });

    // Sort by date descending (newest first)
    return payments.sort((a, b) => b.date.getTime() - a.date.getTime());
  } catch (error) {
    console.error("Error getting branch payments:", error);
    return [];
  }
}

// Get payment summary for a branch
export async function getBranchPaymentSummary(
  userLogin: string,
  owner: string,
  repoId: number,
  repoName: string,
  branchName: string,
  type: "organization" | "personal",
  organizationName?: string
): Promise<BranchPaymentSummary> {
  try {
    const payments = await getBranchPaymentsList(userLogin, owner, repoName, branchName);
    
    const totalAmount = payments.reduce((sum, p) => sum + p.amount, 0);
    const lastPayment = payments[0]; // Already sorted by date desc

    return {
      owner,
      repoId,
      repoName,
      branchName,
      type,
      organizationName,
      totalAmount,
      paymentCount: payments.length,
      lastPaymentDate: lastPayment?.date,
      payments,
    };
  } catch (error) {
    console.error("Error getting payment summary:", error);
    return {
      owner,
      repoId,
      repoName,
      branchName,
      type,
      organizationName,
      totalAmount: 0,
      paymentCount: 0,
      payments: [],
    };
  }
}

// Get all payments for a user (across all branches)
export async function getAllUserPayments(userLogin: string): Promise<BranchPaymentSummary[]> {
  try {
    console.log('Getting all payments for user:', userLogin);
    const selectedBranches = await getAllSelectedBranches(userLogin);
    console.log('Selected branches:', selectedBranches);

    const paymentSummaries = await Promise.all(
      selectedBranches.map(async (branch) => {
        return await getBranchPaymentSummary(
          userLogin,
          branch.owner,
          branch.repoId,
          branch.repoName,
          branch.branchName,
          branch.type,
          branch.organizationName
        );
      })
    );

    return paymentSummaries;
  } catch (error) {
    console.error("Error getting all user payments:", error);
    return [];
  }
}

// Update a payment
export async function updatePayment(
  userLogin: string,
  owner: string,
  repoName: string,
  branchName: string,
  paymentId: string,
  updates: Partial<Pick<Payment, 'amount' | 'description' | 'transactionId'>>
): Promise<void> {
  try {
    const paymentPath = getUserPaymentPath(userLogin, owner, repoName, branchName);
    const paymentRef = doc(db, paymentPath, paymentId);

    await updateDoc(paymentRef, {
      ...updates,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error("Error updating payment:", error);
    throw error;
  }
}

// Delete a payment
export async function deletePayment(
  userLogin: string,
  owner: string,
  repoName: string,
  branchName: string,
  paymentId: string
): Promise<void> {
  try {
    const paymentPath = getUserPaymentPath(userLogin, owner, repoName, branchName);
    const paymentRef = doc(db, paymentPath, paymentId);

    await updateDoc(paymentRef, {
      deleted: true,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error("Error deleting payment:", error);
    throw error;
  }
}

export { db };
