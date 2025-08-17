import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Edit3, Save, Plus, Trash2, CheckCircle, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface EditableSnapshotProps {
  resumeId: string;
  snapshot: any;
  onSnapshotUpdate?: (newSnapshot: any) => void;
}

export default function EditableSnapshot({ resumeId, snapshot, onSnapshotUpdate }: EditableSnapshotProps) {
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [editedSnapshot, setEditedSnapshot] = useState(snapshot);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Auto-save functionality
  useEffect(() => {
    if (hasUnsavedChanges && !isEditing) {
      const autoSaveTimer = setTimeout(() => {
        handleSave(true); // Auto-save
      }, 2000); // 2 seconds delay

      return () => clearTimeout(autoSaveTimer);
    }
  }, [editedSnapshot, hasUnsavedChanges, isEditing]);

  const handleSave = async (isAutoSave = false) => {
    setIsSaving(true);
    try {
      await apiRequest(`/api/update-snapshot`, 'POST', {
        resumeId,
        snapshot: editedSnapshot,
        requestId: Date.now().toString()
      });

      setHasUnsavedChanges(false);
      onSnapshotUpdate?.(editedSnapshot);
      
      if (!isAutoSave) {
        toast({
          title: "Saved Successfully",
          description: "Your resume information has been updated.",
        });
      }
    } catch (error) {
      toast({
        title: "Save Failed",
        description: "Failed to save changes. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const updateField = (path: string, value: any) => {
    const pathArray = path.split('.');
    const newSnapshot = { ...editedSnapshot };
    let current = newSnapshot;
    
    for (let i = 0; i < pathArray.length - 1; i++) {
      if (!current[pathArray[i]]) {
        current[pathArray[i]] = {};
      }
      current = current[pathArray[i]];
    }
    
    current[pathArray[pathArray.length - 1]] = value;
    setEditedSnapshot(newSnapshot);
    setHasUnsavedChanges(true);
  };

  const addExperience = () => {
    const newExp = {
      role: "",
      org: "",
      duration: "",
      bullets: [""]
    };
    setEditedSnapshot({
      ...editedSnapshot,
      experience: [...(editedSnapshot.experience || []), newExp]
    });
    setHasUnsavedChanges(true);
  };

  const addEducation = () => {
    const newEdu = {
      degree: "",
      institute: "",
      years: ""
    };
    setEditedSnapshot({
      ...editedSnapshot,
      education: [...(editedSnapshot.education || []), newEdu]
    });
    setHasUnsavedChanges(true);
  };

  const removeItem = (section: string, index: number) => {
    const newSection = [...(editedSnapshot[section] || [])];
    newSection.splice(index, 1);
    setEditedSnapshot({
      ...editedSnapshot,
      [section]: newSection
    });
    setHasUnsavedChanges(true);
  };

  return (
    <div className="space-y-6" data-testid="editable-snapshot">
      {/* Header with Edit/Save Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Resume Snapshot</h2>
          {hasUnsavedChanges && (
            <Badge variant="outline" className="flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              Unsaved Changes
            </Badge>
          )}
          {isSaving && (
            <Badge className="flex items-center gap-1">
              <CheckCircle className="w-3 h-3" />
              Saving...
            </Badge>
          )}
        </div>
        
        <div className="flex gap-2">
          <Button
            onClick={() => setIsEditing(!isEditing)}
            variant={isEditing ? "default" : "outline"}
            data-testid="button-toggle-edit"
          >
            <Edit3 className="w-4 h-4 mr-2" />
            {isEditing ? 'Preview' : 'Edit'}
          </Button>
          
          {hasUnsavedChanges && (
            <Button onClick={() => handleSave()} disabled={isSaving} data-testid="button-save">
              <Save className="w-4 h-4 mr-2" />
              Save Changes
            </Button>
          )}
        </div>
      </div>

      {/* Personal Information */}
      <Card>
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              {isEditing ? (
                <Input
                  id="name"
                  value={editedSnapshot.name || ""}
                  onChange={(e) => updateField('name', e.target.value)}
                  data-testid="input-name"
                />
              ) : (
                <p className="p-2 bg-gray-50 dark:bg-gray-800 rounded">{editedSnapshot.name || "Not specified"}</p>
              )}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              {isEditing ? (
                <Input
                  id="email"
                  type="email"
                  value={editedSnapshot.email || ""}
                  onChange={(e) => updateField('email', e.target.value)}
                  data-testid="input-email"
                />
              ) : (
                <p className="p-2 bg-gray-50 dark:bg-gray-800 rounded">{editedSnapshot.email || "Not specified"}</p>
              )}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              {isEditing ? (
                <Input
                  id="phone"
                  value={editedSnapshot.phone || ""}
                  onChange={(e) => updateField('phone', e.target.value)}
                  data-testid="input-phone"
                />
              ) : (
                <p className="p-2 bg-gray-50 dark:bg-gray-800 rounded">{editedSnapshot.phone || "Not specified"}</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Experience Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Work Experience</CardTitle>
            {isEditing && (
              <Button onClick={addExperience} size="sm" data-testid="button-add-experience">
                <Plus className="w-4 h-4 mr-2" />
                Add Experience
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {(editedSnapshot.experience || []).map((exp: any, index: number) => (
            <div key={index} className="border rounded-lg p-4">
              {isEditing ? (
                <div className="space-y-3">
                  <div className="flex justify-between items-start">
                    <div className="grid md:grid-cols-2 gap-3 flex-1">
                      <Input
                        placeholder="Job Title"
                        value={exp.role || ""}
                        onChange={(e) => updateField(`experience.${index}.role`, e.target.value)}
                        data-testid={`input-experience-role-${index}`}
                      />
                      <Input
                        placeholder="Company"
                        value={exp.org || ""}
                        onChange={(e) => updateField(`experience.${index}.org`, e.target.value)}
                        data-testid={`input-experience-org-${index}`}
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeItem('experience', index)}
                      data-testid={`button-remove-experience-${index}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  <Input
                    placeholder="Duration (e.g., Jan 2020 - Present)"
                    value={exp.duration || ""}
                    onChange={(e) => updateField(`experience.${index}.duration`, e.target.value)}
                    data-testid={`input-experience-duration-${index}`}
                  />
                  <Textarea
                    placeholder="Key achievements and responsibilities..."
                    value={Array.isArray(exp.bullets) ? exp.bullets.join('\n') : exp.bullets || ""}
                    onChange={(e) => updateField(`experience.${index}.bullets`, e.target.value.split('\n'))}
                    rows={3}
                    data-testid={`textarea-experience-bullets-${index}`}
                  />
                </div>
              ) : (
                <div>
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h4 className="font-semibold">{exp.role || "Position"}</h4>
                      <p className="text-gray-600 dark:text-gray-400">{exp.org || "Company"}</p>
                    </div>
                    <Badge variant="outline">{exp.duration || "Duration"}</Badge>
                  </div>
                  {exp.bullets && exp.bullets.length > 0 && (
                    <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                      {exp.bullets.map((bullet: string, bulletIndex: number) => (
                        <li key={bulletIndex}>• {bullet}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          ))}
          
          {(!editedSnapshot.experience || editedSnapshot.experience.length === 0) && (
            <p className="text-center text-gray-500 py-8">No work experience found</p>
          )}
        </CardContent>
      </Card>

      {/* Education Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Education</CardTitle>
            {isEditing && (
              <Button onClick={addEducation} size="sm" data-testid="button-add-education">
                <Plus className="w-4 h-4 mr-2" />
                Add Education
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {(editedSnapshot.education || []).map((edu: any, index: number) => (
            <div key={index} className="border rounded-lg p-4">
              {isEditing ? (
                <div className="space-y-3">
                  <div className="flex justify-between items-start">
                    <div className="grid md:grid-cols-2 gap-3 flex-1">
                      <Input
                        placeholder="Degree (e.g., B.Tech, M.Tech, MBA)"
                        value={edu.degree || ""}
                        onChange={(e) => updateField(`education.${index}.degree`, e.target.value)}
                        data-testid={`input-education-degree-${index}`}
                      />
                      <Input
                        placeholder="Institution"
                        value={edu.institute || ""}
                        onChange={(e) => updateField(`education.${index}.institute`, e.target.value)}
                        data-testid={`input-education-institute-${index}`}
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeItem('education', index)}
                      data-testid={`button-remove-education-${index}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  <Input
                    placeholder="Years (e.g., 2020-2024, Expected May 2026)"
                    value={edu.years || ""}
                    onChange={(e) => updateField(`education.${index}.years`, e.target.value)}
                    data-testid={`input-education-years-${index}`}
                  />
                </div>
              ) : (
                <div>
                  <h4 className="font-semibold">{edu.degree || "Degree"}</h4>
                  <p className="text-gray-600 dark:text-gray-400">{edu.institute || "Institution"}</p>
                  <p className="text-sm text-gray-500">{edu.years || "Years"}</p>
                </div>
              )}
            </div>
          ))}
          
          {(!editedSnapshot.education || editedSnapshot.education.length === 0) && (
            <div className="text-center py-8">
              <p className="text-gray-500 mb-2">No education found</p>
              {isEditing && (
                <Button onClick={addEducation} variant="outline" data-testid="button-add-first-education">
                  Add Education Information
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Skills Section */}
      <Card>
        <CardHeader>
          <CardTitle>Skills</CardTitle>
        </CardHeader>
        <CardContent>
          {isEditing ? (
            <div className="space-y-4">
              <div>
                <Label>Technical Skills</Label>
                <Textarea
                  placeholder="Enter technical skills separated by commas"
                  value={(editedSnapshot.skills?.technical || []).join(', ')}
                  onChange={(e) => updateField('skills.technical', e.target.value.split(',').map(s => s.trim()).filter(Boolean))}
                  data-testid="textarea-technical-skills"
                />
              </div>
              <div>
                <Label>Soft Skills</Label>
                <Textarea
                  placeholder="Enter soft skills separated by commas"
                  value={(editedSnapshot.skills?.soft || []).join(', ')}
                  onChange={(e) => updateField('skills.soft', e.target.value.split(',').map(s => s.trim()).filter(Boolean))}
                  data-testid="textarea-soft-skills"
                />
              </div>
              <div>
                <Label>Tools & Technologies</Label>
                <Textarea
                  placeholder="Enter tools and technologies separated by commas"
                  value={(editedSnapshot.skills?.tools || []).join(', ')}
                  onChange={(e) => updateField('skills.tools', e.target.value.split(',').map(s => s.trim()).filter(Boolean))}
                  data-testid="textarea-tools"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {['technical', 'soft', 'tools'].map((skillType) => (
                <div key={skillType}>
                  <h4 className="font-medium mb-2 capitalize">{skillType} Skills</h4>
                  <div className="flex flex-wrap gap-2">
                    {(editedSnapshot.skills?.[skillType] || []).map((skill: string, index: number) => (
                      <Badge key={index} variant="secondary">{skill}</Badge>
                    ))}
                    {(!editedSnapshot.skills?.[skillType] || editedSnapshot.skills[skillType].length === 0) && (
                      <p className="text-gray-500">No {skillType} skills listed</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Warnings */}
      {editedSnapshot.warnings && editedSnapshot.warnings.length > 0 && (
        <Card className="border-orange-200 bg-orange-50 dark:bg-orange-900/10">
          <CardHeader>
            <CardTitle className="text-orange-800 dark:text-orange-200 flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              Parsing Warnings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1">
              {editedSnapshot.warnings.map((warning: string, index: number) => (
                <li key={index} className="text-orange-700 dark:text-orange-300">• {warning}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}