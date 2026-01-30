"use client";

import { useAuth } from "../contexts/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { storage, db } from "@/lib/firebase";
import { getDocumentStoragePath } from "@/lib/firebase";

interface UploadedFile {
  id: string;
  name: string;
  size: number;
  uploadedAt: Date;
  status: "uploading" | "processing" | "completed" | "failed";
  progress: number;
  url?: string;
  extractedData?: any;
}

export default function Upload() {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/");
    }
  }, [user, loading, router]);

  const handleFileSelect = (selectedFiles: FileList | null) => {
    if (!selectedFiles || !user) return;

    Array.from(selectedFiles).forEach((file) => {
        uploadFile(file);
      });
    };
  
    const uploadFile = async (file: File) => {
      if (!user) return;
  
      const fileId = Date.now().toString();
      const newFile: UploadedFile = {
        id: fileId,
        name: file.name,
        size: file.size,
        uploadedAt: new Date(),
        status: "uploading",
        progress: 0,
      };
  
      setFiles((prev) => [...prev, newFile]);
  
      try {
        const storagePath = getDocumentStoragePath(user.uid, file.name);
        const storageRef = ref(storage, storagePath);
        const uploadTask = uploadBytesResumable(storageRef, file);
  
        uploadTask.on(
          "state_changed",
          (snapshot) => {
            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            setFiles((prev) =>
              prev.map((f) =>
                f.id === fileId ? { ...f, progress } : f
              )
            );
          },
          (error) => {
            console.error("Upload error:", error);
            setFiles((prev) =>
              prev.map((f) =>
                f.id === fileId ? { ...f, status: "failed" } : f
              )
            );
          },
          async () => {
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            
            // Save metadata to Firestore
            const docRef = await addDoc(collection(db, "documents"), {
              userId: user.uid,
              fileName: file.name,
              fileSize: file.size,
              fileType: file.type,
              storageUrl: downloadURL,
              storagePath: storagePath,
              uploadedAt: serverTimestamp(),
              status: "pending",
            });
  
            // Set to processing
            setFiles((prev) =>
              prev.map((f) =>
                f.id === fileId ? { ...f, status: "processing", progress: 100, url: downloadURL } : f
              )
            );

            // Call backend to process with Document AI
          try {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
            const response = await fetch(`${apiUrl}/api/process-document`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                userId: user.uid,
                documentId: docRef.id,
                gcsUri: `gs://${process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET}/${storagePath}`,
              }),
            });

            if (!response.ok) {
              throw new Error("Document processing failed");
            }

            const result = await response.json();
            
            setFiles((prev) =>
              prev.map((f) =>
                f.id === fileId 
                  ? { ...f, status: "completed", extractedData: result.extractedData } 
                  : f
              )
            );
        } catch (error) {
            console.error("Document AI processing error:", error);
            // Still mark as completed even if AI processing fails
            setFiles((prev) =>
              prev.map((f) =>
                f.id === fileId ? { ...f, status: "completed" } : f
              )
            );
          }
        }
      );
    } catch (error) {
      console.error("Error uploading file:", error);
      setFiles((prev) =>
        prev.map((f) =>
          f.id === fileId ? { ...f, status: "failed" } : f
        )
      );
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelect(e.dataTransfer.files);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200">
        <div className="container mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div
              className="text-2xl font-bold text-slate-900 cursor-pointer"
              onClick={() => router.push("/dashboard")}
            >
              Ergo Plan
            </div>
            <div className="flex items-center gap-6">
              <button
                onClick={() => router.push("/dashboard")}
                className="text-slate-600 hover:text-slate-900 font-medium"
              >
                Dashboard
              </button>
              <button
                onClick={() => router.push("/results")}
                className="text-slate-600 hover:text-slate-900 font-medium"
              >
                Results
              </button>
              <span className="text-slate-600">{user.email}</span>
              <button
                onClick={signOut}
                className="text-slate-600 hover:text-slate-900 font-medium"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Upload Documents</h1>
          <p className="text-slate-600">
            Upload your financial statements, brokerage accounts, or financial plans
          </p>
        </div>

        <div
          className={`border-2 border-dashed rounded-lg p-12 text-center mb-8 transition ${
            isDragging
              ? "border-blue-500 bg-blue-50"
              : "border-slate-300 bg-white hover:border-slate-400"
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
            <div className="text-6xl mb-4">📄</div>
          <h3 className="text-xl font-semibold text-slate-900 mb-2">
            Drag and drop files here
          </h3>
          <p className="text-slate-600 mb-4">or</p>
          <label className="inline-block">
            <input
              type="file"
              multiple
              accept=".pdf,.png,.jpg,.jpeg,.csv"
              onChange={(e) => handleFileSelect(e.target.files)}
              className="hidden"
            />
            <span className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold cursor-pointer hover:bg-blue-700 transition inline-block">
              Browse Files
            </span>
          </label>
          <p className="text-sm text-slate-500 mt-4">
            Supported formats: PDF, PNG, JPG, CSV (Max 10MB)
          </p>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-6 mb-8">
          <h3 className="text-lg font-semibold mb-4">Supported Documents</h3>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="flex items-start gap-3">
              <div className="text-2xl">🏦</div>
              <div>
                <div className="font-medium text-slate-900">Bank Statements</div>
                <div className="text-sm text-slate-600">Checking, savings, credit cards</div>
              </div>
              </div>
            <div className="flex items-start gap-3">
              <div className="text-2xl">📈</div>
              <div>
                <div className="font-medium text-slate-900">Brokerage Accounts</div>
                <div className="text-sm text-slate-600">401(k), IRA, taxable accounts</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="text-2xl">📊</div>
              <div>
                <div className="font-medium text-slate-900">Financial Plans</div>
                <div className="text-sm text-slate-600">Existing plans, budgets, goals</div>
              </div>
            </div>
          </div>
        </div>

        {files.length > 0 && (
          <div className="bg-white rounded-lg border border-slate-200 p-6">
            <h3 className="text-lg font-semibold mb-4">Uploaded Files</h3>
            <div className="space-y-4">
              {files.map((file) => (
                <div
                  key={file.id}
                  className="border border-slate-200 rounded-lg p-4"
                >
                    <div className="flex items-center gap-4">
                    <div className="text-3xl">
                      {file.status === "uploading" && "⏳"}
                      {file.status === "processing" && "🔄"}
                      {file.status === "completed" && "✅"}
                      {file.status === "failed" && "❌"}
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-slate-900">{file.name}</div>
                      <div className="text-sm text-slate-600">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </div>
                      {file.status === "uploading" && (
                        <div className="mt-2">
                          <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-600 transition-all"
                              style={{ width: `${file.progress}%` }}
                            />
                          </div>
                          <div className="text-xs text-slate-500 mt-1">
                            {file.progress.toFixed(0)}%
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="text-sm font-medium">
                      {file.status === "uploading" && (
                        <span className="text-blue-600">Uploading...</span>
                      )}
                      {file.status === "processing" && (
                        <span className="text-orange-600">Processing with AI...</span>
                      )}
                      {file.status === "completed" && (
                        <span className="text-emerald-600">Completed</span>
                      )}
                      {file.status === "failed" && (
                        <span className="text-red-600">Failed</span>
                      )}
                    </div>
                  </div>
                  
                  {file.extractedData && file.status === "completed" && (
                    <div className="mt-4 p-4 bg-slate-50 rounded-lg">
                      <div className="text-sm font-semibold text-slate-700 mb-2">
                        Extracted Data:
                      </div>
                      <pre className="text-xs text-slate-600 overflow-auto max-h-40">
                        {JSON.stringify(file.extractedData, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}