"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Plus,
  Trash2,
  Edit2,
  Save,
  X,
  Loader2,
} from "lucide-react";
import {
  Feature,
  getBranchFeatures,
  deleteBranchFeature,
  updateBranchFeature,
  addBranchFeature,
} from "@/lib/firebase";

interface BranchFeaturesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  repoId: number;
  repoName: string;
  owner: string;
  branchName: string;
  mode: "view" | "edit";
  type: "organization" | "personal";
  organizationName?: string;
  userLogin: string;
}

export function BranchFeaturesDialog({
  open,
  onOpenChange,
  repoId,
  repoName,
  owner,
  branchName,
  mode: initialMode,
  type,
  organizationName,
  userLogin,
}: BranchFeaturesDialogProps) {
  const [features, setFeatures] = useState<Feature[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [mode, setMode] = useState<"view" | "edit">(initialMode);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [newFeatureText, setNewFeatureText] = useState("");

  // Load features when dialog opens
  useEffect(() => {
    if (open) {
      setMode(initialMode);
      loadFeatures();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, repoId, branchName]);

  const loadFeatures = async () => {
    setLoading(true);
    try {
      const loadedFeatures = await getBranchFeatures(userLogin, owner, repoId, repoName, branchName);
      setFeatures(loadedFeatures);
    } catch (error) {
      console.error("Failed to load features:", error);
      toast.error("Failed to load features");
    } finally {
      setLoading(false);
    }
  };

  const handleAddFeature = async () => {
    if (!newFeatureText.trim()) {
      toast.error("Please enter a feature description");
      return;
    }

    setSaving(true);
    try {
      const newFeature = await addBranchFeature(
        userLogin,
        owner,
        repoId,
        repoName,
        branchName,
        newFeatureText.trim(),
        type,
        organizationName
      );
      setFeatures([...features, newFeature]);
      setNewFeatureText("");
      toast.success("Feature added successfully");
    } catch (error) {
      console.error("Failed to add feature:", error);
      toast.error("Failed to add feature");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateFeature = async (featureId: string) => {
    if (!editText.trim()) {
      toast.error("Feature text cannot be empty");
      return;
    }

    setSaving(true);
    try {
      await updateBranchFeature(userLogin, owner, repoId, repoName, branchName, featureId, editText.trim());
      setFeatures(
        features.map((f) =>
          f.id === featureId
            ? { ...f, text: editText.trim(), updatedAt: new Date() }
            : f
        )
      );
      setEditingId(null);
      setEditText("");
      toast.success("Feature updated successfully");
    } catch (error) {
      console.error("Failed to update feature:", error);
      toast.error("Failed to update feature");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFeature = async (featureId: string) => {
    setSaving(true);
    try {
      await deleteBranchFeature(userLogin, owner, repoId, repoName, branchName, featureId);
      setFeatures(features.filter((f) => f.id !== featureId));
      toast.success("Feature deleted successfully");
    } catch (error) {
      console.error("Failed to delete feature:", error);
      toast.error("Failed to delete feature");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAndClose = () => {
    setMode("view");
    setEditingId(null);
    setEditText("");
    setNewFeatureText("");
    onOpenChange(false);
    toast.success("Changes saved successfully");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Branch Features: {branchName}</span>
            {mode === "view" && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setMode("edit")}
              >
                <Edit2 className="h-4 w-4 mr-2" />
                Edit
              </Button>
            )}
          </DialogTitle>
          <DialogDescription>
            {mode === "view"
              ? "View all features for this branch"
              : "Add, edit, or remove features for this branch"}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 py-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
              <span className="ml-2 text-sm text-gray-400">
                Loading features...
              </span>
            </div>
          ) : features.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p className="text-sm">No features added yet</p>
              {mode === "edit" && (
                <p className="text-xs mt-1">Add your first feature below</p>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {features.map((feature, index) => (
                <div
                  key={feature.id}
                  className="p-3 rounded-lg border border-gray-700 bg-gray-800/50"
                >
                  <div className="flex items-start gap-3">
                    <Badge variant="secondary" className="mt-1">
                      {index + 1}
                    </Badge>
                    {mode === "edit" && editingId === feature.id ? (
                      <div className="flex-1">
                        <Input
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          placeholder="Feature description"
                          className="mb-2"
                          autoFocus
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleUpdateFeature(feature.id)}
                            disabled={saving}
                          >
                            <Save className="h-3 w-3 mr-1" />
                            Save
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingId(null);
                              setEditText("");
                            }}
                          >
                            <X className="h-3 w-3 mr-1" />
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex-1">
                          <p className="text-sm text-white">{feature.text}</p>
                          <p className="text-xs text-gray-500 mt-1">
                            Updated:{" "}
                            {new Date(feature.updatedAt).toLocaleString()}
                          </p>
                        </div>
                        {mode === "edit" && (
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setEditingId(feature.id);
                                setEditText(feature.text);
                              }}
                              disabled={saving}
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeleteFeature(feature.id)}
                              disabled={saving}
                            >
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add New Feature */}
          {mode === "edit" && (
            <div className="pt-4 border-t border-gray-700">
              <h4 className="text-sm font-medium text-white mb-3">
                Add New Feature
              </h4>
              <div className="flex gap-2">
                <Input
                  value={newFeatureText}
                  onChange={(e) => setNewFeatureText(e.target.value)}
                  placeholder="Enter feature description..."
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleAddFeature();
                    }
                  }}
                />
                <Button
                  onClick={handleAddFeature}
                  disabled={saving || !newFeatureText.trim()}
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t border-gray-700">
          {mode === "edit" ? (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveAndClose}>Done</Button>
            </>
          ) : (
            <Button onClick={() => onOpenChange(false)}>Close</Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
