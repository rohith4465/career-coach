import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { UseResumeAnalyzerReturn } from "@/hooks/use-resume-analyzer";
import type { ResumeSnapshot } from "@shared/schema";

interface SnapshotTabProps {
  analyzer: UseResumeAnalyzerReturn;
}

export default function SnapshotTab({ analyzer }: SnapshotTabProps) {
  const { snapshot, isUploading, isUpdating, updateSnapshot } = analyzer;
  const [isEditing, setIsEditing] = useState(false);
  const [editedData, setEditedData] = useState<ResumeSnapshot | null>(null);
  
  const handleEditStart = () => {
    setEditedData(JSON.parse(JSON.stringify(snapshot))); // Deep copy
    setIsEditing(true);
  };
  
  const handleSave = async () => {
    if (editedData && updateSnapshot) {
      try {
        await updateSnapshot(editedData);
        setIsEditing(false);
        setEditedData(null);
      } catch (error) {
        console.error('Failed to update snapshot:', error);
        // Keep editing mode open on error
      }
    }
  };
  
  const handleCancel = () => {
    setIsEditing(false);
    setEditedData(null);
  };
  
  const currentData = isEditing ? editedData : snapshot;

  if (isUploading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!currentData) {
    return (
      <div className="text-center py-12">
        <i className="fas fa-upload text-6xl text-gray-300 mb-4"></i>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Upload Your Resume</h3>
        <p className="text-gray-600 mb-6">Get started by uploading your resume to see a structured snapshot</p>
        <div className="w-16 h-1 bg-gray-200 mx-auto rounded-full">
          <div className="w-4 h-1 bg-primary rounded-full"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Edit Controls */}
      {snapshot && (
        <div className="flex justify-between items-center bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <i className="fas fa-edit text-blue-600"></i>
            <span className="text-blue-900 font-medium">
              {isEditing ? "Editing Mode - Make changes and save" : "Review parsed data and make corrections if needed"}
            </span>
          </div>
          <div className="flex space-x-2">
            {isEditing ? (
              <>
                <Button onClick={handleSave} size="sm" disabled={isUpdating} data-testid="button-save-edits">
                  {isUpdating ? (
                    <><i className="fas fa-spinner fa-spin mr-2"></i>Saving...</>
                  ) : (
                    <><i className="fas fa-check mr-2"></i>Save Changes</>
                  )}
                </Button>
                <Button onClick={handleCancel} variant="outline" size="sm" disabled={isUpdating} data-testid="button-cancel-edits">
                  <i className="fas fa-times mr-2"></i>Cancel
                </Button>
              </>
            ) : (
              <Button onClick={handleEditStart} variant="outline" size="sm" data-testid="button-start-edit">
                <i className="fas fa-pencil mr-2"></i>Edit Data
              </Button>
            )}
          </div>
        </div>
      )}
      {/* Contact Info */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-contact-info">Contact Information</h3>
        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <span className="text-sm font-medium text-gray-500">Name:</span>
                {isEditing ? (
                  <Input
                    value={editedData?.name || ""}
                    onChange={(e) => setEditedData(prev => prev ? {...prev, name: e.target.value} : null)}
                    className="mt-1"
                    data-testid="input-edit-name"
                  />
                ) : (
                  <p className="text-gray-900" data-testid="text-name">{currentData.name}</p>
                )}
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Email:</span>
                {isEditing ? (
                  <Input
                    value={editedData?.email || ""}
                    onChange={(e) => setEditedData(prev => prev ? {...prev, email: e.target.value} : null)}
                    className="mt-1"
                    data-testid="input-edit-email"
                  />
                ) : (
                  <p className="text-gray-900" data-testid="text-email">{currentData.email || "Not provided"}</p>
                )}
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Phone:</span>
                {isEditing ? (
                  <Input
                    value={editedData?.phone || ""}
                    onChange={(e) => setEditedData(prev => prev ? {...prev, phone: e.target.value} : null)}
                    className="mt-1"
                    data-testid="input-edit-phone"
                  />
                ) : (
                  <p className="text-gray-900" data-testid="text-phone">{currentData.phone || "Not provided"}</p>
                )}
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Links:</span>
                {isEditing ? (
                  <Textarea
                    value={editedData?.links.join('\n') || ""}
                    onChange={(e) => setEditedData(prev => prev ? {...prev, links: e.target.value.split('\n').filter(l => l.trim())} : null)}
                    placeholder="One link per line"
                    rows={3}
                    className="mt-1"
                    data-testid="textarea-edit-links"
                  />
                ) : (
                  <div className="flex flex-wrap gap-2" data-testid="container-links">
                    {currentData.links.map((link, index) => (
                      <a
                        key={index}
                        href={link.startsWith('http') ? link : `https://${link}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline text-sm"
                        data-testid={`link-external-${index}`}
                      >
                        {link}
                      </a>
                    ))}
                    {currentData.links.length === 0 && (
                      <span className="text-gray-500 text-sm">None provided</span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Warnings */}
      {snapshot && snapshot.warnings.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-warnings">Warnings</h3>
          <Card className="border-orange-200 bg-orange-50">
            <CardContent className="p-4">
              <div className="space-y-2">
                {snapshot?.warnings.map((warning, index) => (
                  <div key={index} className="flex items-center text-sm text-orange-700" data-testid={`warning-${index}`}>
                    <i className="fas fa-exclamation-triangle mr-2"></i>
                    {warning}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Education */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-education">Education</h3>
        {currentData.education.length > 0 ? (
          <div className="space-y-4">
            {currentData.education.map((edu, index) => (
              <Card key={index} data-testid={`education-card-${index}`}>
                <CardContent className="p-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <span className="text-sm font-medium text-gray-500">Degree:</span>
                      {isEditing ? (
                        <Input
                          value={editedData?.education[index]?.degree || ""}
                          onChange={(e) => setEditedData(prev => {
                            if (!prev) return null;
                            const newEducation = [...prev.education];
                            newEducation[index] = { ...newEducation[index], degree: e.target.value };
                            return { ...prev, education: newEducation };
                          })}
                          className="mt-1"
                          data-testid={`input-edit-degree-${index}`}
                        />
                      ) : (
                        <p className="text-gray-900 mt-1">{edu.degree}</p>
                      )}
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-500">Institution:</span>
                      {isEditing ? (
                        <Input
                          value={editedData?.education[index]?.institute || ""}
                          onChange={(e) => setEditedData(prev => {
                            if (!prev) return null;
                            const newEducation = [...prev.education];
                            newEducation[index] = { ...newEducation[index], institute: e.target.value };
                            return { ...prev, education: newEducation };
                          })}
                          className="mt-1"
                          data-testid={`input-edit-institute-${index}`}
                        />
                      ) : (
                        <p className="text-gray-900 mt-1">{edu.institute}</p>
                      )}
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-500">Years:</span>
                      {isEditing ? (
                        <Input
                          value={editedData?.education[index]?.years || ""}
                          onChange={(e) => setEditedData(prev => {
                            if (!prev) return null;
                            const newEducation = [...prev.education];
                            newEducation[index] = { ...newEducation[index], years: e.target.value };
                            return { ...prev, education: newEducation };
                          })}
                          className="mt-1"
                          data-testid={`input-edit-years-${index}`}
                        />
                      ) : (
                        <p className="text-gray-900 mt-1">{edu.years}</p>
                      )}
                    </div>
                  </div>
                  {isEditing && (
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <Button 
                        onClick={() => setEditedData(prev => {
                          if (!prev) return null;
                          const newEducation = prev.education.filter((_, i) => i !== index);
                          return { ...prev, education: newEducation };
                        })}
                        variant="outline"
                        size="sm"
                        className="text-red-600 hover:text-red-800"
                        data-testid={`button-remove-education-${index}`}
                      >
                        <i className="fas fa-trash mr-2"></i>Remove
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
            {isEditing && (
              <Card className="border-dashed border-gray-300">
                <CardContent className="p-4">
                  <Button
                    onClick={() => setEditedData(prev => {
                      if (!prev) return null;
                      const newEducation = [...prev.education, { degree: "", institute: "", years: "" }];
                      return { ...prev, education: newEducation };
                    })}
                    variant="outline"
                    className="w-full"
                    data-testid="button-add-education"
                  >
                    <i className="fas fa-plus mr-2"></i>Add Education
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        ) : (
          <Card>
            <CardContent className="p-4 text-center text-gray-500">
              {isEditing ? (
                <Button
                  onClick={() => setEditedData(prev => {
                    if (!prev) return null;
                    return { ...prev, education: [{ degree: "", institute: "", years: "" }] };
                  })}
                  variant="outline"
                  data-testid="button-add-first-education"
                >
                  <i className="fas fa-plus mr-2"></i>Add Education
                </Button>
              ) : (
                "No education information found"
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Experience */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-experience">Experience</h3>
        {currentData.experience.length > 0 ? (
          <div className="space-y-6">
            {currentData.experience.map((exp, index) => (
              <Card key={index} data-testid={`experience-card-${index}`}>
                <CardContent className="p-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div>
                      <span className="text-sm font-medium text-gray-500">Role:</span>
                      {isEditing ? (
                        <Input
                          value={editedData?.experience[index]?.role || ""}
                          onChange={(e) => setEditedData(prev => {
                            if (!prev) return null;
                            const newExperience = [...prev.experience];
                            newExperience[index] = { ...newExperience[index], role: e.target.value };
                            return { ...prev, experience: newExperience };
                          })}
                          className="mt-1"
                          data-testid={`input-edit-role-${index}`}
                        />
                      ) : (
                        <h4 className="font-semibold text-gray-900 mt-1">{exp.role}</h4>
                      )}
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-500">Organization:</span>
                      {isEditing ? (
                        <Input
                          value={editedData?.experience[index]?.org || ""}
                          onChange={(e) => setEditedData(prev => {
                            if (!prev) return null;
                            const newExperience = [...prev.experience];
                            newExperience[index] = { ...newExperience[index], org: e.target.value };
                            return { ...prev, experience: newExperience };
                          })}
                          className="mt-1"
                          data-testid={`input-edit-org-${index}`}
                        />
                      ) : (
                        <p className="text-gray-600 mt-1">{exp.org}</p>
                      )}
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-500">Duration:</span>
                      {isEditing ? (
                        <Input
                          value={editedData?.experience[index]?.duration || ""}
                          onChange={(e) => setEditedData(prev => {
                            if (!prev) return null;
                            const newExperience = [...prev.experience];
                            newExperience[index] = { ...newExperience[index], duration: e.target.value };
                            return { ...prev, experience: newExperience };
                          })}
                          className="mt-1"
                          data-testid={`input-edit-duration-${index}`}
                        />
                      ) : (
                        <span className="text-sm text-gray-500 mt-1 block">{exp.duration}</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500 mb-2 block">Key Achievements:</span>
                    {isEditing ? (
                      <div className="space-y-2">
                        {(editedData?.experience[index]?.bullets || []).map((bullet, bulletIndex) => (
                          <div key={bulletIndex} className="flex gap-2">
                            <Input
                              value={bullet}
                              onChange={(e) => setEditedData(prev => {
                                if (!prev) return null;
                                const newExperience = [...prev.experience];
                                const newBullets = [...newExperience[index].bullets];
                                newBullets[bulletIndex] = e.target.value;
                                newExperience[index] = { ...newExperience[index], bullets: newBullets };
                                return { ...prev, experience: newExperience };
                              })}
                              placeholder="Achievement or responsibility"
                              data-testid={`input-edit-bullet-${index}-${bulletIndex}`}
                            />
                            <Button
                              onClick={() => setEditedData(prev => {
                                if (!prev) return null;
                                const newExperience = [...prev.experience];
                                const newBullets = newExperience[index].bullets.filter((_, i) => i !== bulletIndex);
                                newExperience[index] = { ...newExperience[index], bullets: newBullets };
                                return { ...prev, experience: newExperience };
                              })}
                              variant="outline"
                              size="sm"
                              className="text-red-600 hover:text-red-800 flex-shrink-0"
                              data-testid={`button-remove-bullet-${index}-${bulletIndex}`}
                            >
                              <i className="fas fa-trash"></i>
                            </Button>
                          </div>
                        ))}
                        <Button
                          onClick={() => setEditedData(prev => {
                            if (!prev) return null;
                            const newExperience = [...prev.experience];
                            const newBullets = [...newExperience[index].bullets, ""];
                            newExperience[index] = { ...newExperience[index], bullets: newBullets };
                            return { ...prev, experience: newExperience };
                          })}
                          variant="outline"
                          size="sm"
                          data-testid={`button-add-bullet-${index}`}
                        >
                          <i className="fas fa-plus mr-2"></i>Add Achievement
                        </Button>
                      </div>
                    ) : (
                      <ul className="space-y-1 text-sm text-gray-700">
                        {exp.bullets.map((bullet, bulletIndex) => (
                          <li key={bulletIndex}>• {bullet}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {isEditing && (
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <Button 
                        onClick={() => setEditedData(prev => {
                          if (!prev) return null;
                          const newExperience = prev.experience.filter((_, i) => i !== index);
                          return { ...prev, experience: newExperience };
                        })}
                        variant="outline"
                        size="sm"
                        className="text-red-600 hover:text-red-800"
                        data-testid={`button-remove-experience-${index}`}
                      >
                        <i className="fas fa-trash mr-2"></i>Remove Experience
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
            {isEditing && (
              <Card className="border-dashed border-gray-300">
                <CardContent className="p-4">
                  <Button
                    onClick={() => setEditedData(prev => {
                      if (!prev) return null;
                      const newExperience = [...prev.experience, { role: "", org: "", duration: "", bullets: [""] }];
                      return { ...prev, experience: newExperience };
                    })}
                    variant="outline"
                    className="w-full"
                    data-testid="button-add-experience"
                  >
                    <i className="fas fa-plus mr-2"></i>Add Experience
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        ) : (
          <Card>
            <CardContent className="p-4 text-center text-gray-500">
              {isEditing ? (
                <Button
                  onClick={() => setEditedData(prev => {
                    if (!prev) return null;
                    return { ...prev, experience: [{ role: "", org: "", duration: "", bullets: [""] }] };
                  })}
                  variant="outline"
                  data-testid="button-add-first-experience"
                >
                  <i className="fas fa-plus mr-2"></i>Add Experience
                </Button>
              ) : (
                "No work experience found"
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Skills */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-skills">Skills</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Technical Skills</h4>
            {isEditing ? (
              <div className="space-y-2">
                <Textarea
                  value={editedData?.skills.technical.join(', ') || ""}
                  onChange={(e) => setEditedData(prev => prev ? {
                    ...prev, 
                    skills: {
                      ...prev.skills,
                      technical: e.target.value.split(',').map(s => s.trim()).filter(s => s)
                    }
                  } : null)}
                  placeholder="React, JavaScript, Python (comma-separated)"
                  rows={3}
                  data-testid="textarea-edit-technical-skills"
                />
              </div>
            ) : (
              <div className="flex flex-wrap gap-2" data-testid="container-technical-skills">
                {currentData.skills.technical.map((skill, index) => (
                  <Badge key={index} variant="secondary" className="bg-blue-100 text-blue-800">
                    {skill}
                  </Badge>
                ))}
                {currentData.skills.technical.length === 0 && (
                  <span className="text-gray-500 text-sm">None listed</span>
                )}
              </div>
            )}
          </div>
          
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Tools</h4>
            {isEditing ? (
              <div className="space-y-2">
                <Textarea
                  value={editedData?.skills.tools.join(', ') || ""}
                  onChange={(e) => setEditedData(prev => prev ? {
                    ...prev, 
                    skills: {
                      ...prev.skills,
                      tools: e.target.value.split(',').map(s => s.trim()).filter(s => s)
                    }
                  } : null)}
                  placeholder="Git, Docker, AWS (comma-separated)"
                  rows={3}
                  data-testid="textarea-edit-tools"
                />
              </div>
            ) : (
              <div className="flex flex-wrap gap-2" data-testid="container-tools">
                {currentData.skills.tools.map((tool, index) => (
                  <Badge key={index} variant="secondary" className="bg-green-100 text-green-800">
                    {tool}
                  </Badge>
                ))}
                {currentData.skills.tools.length === 0 && (
                  <span className="text-gray-500 text-sm">None listed</span>
                )}
              </div>
            )}
          </div>
          
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Soft Skills</h4>
            {isEditing ? (
              <div className="space-y-2">
                <Textarea
                  value={editedData?.skills.soft.join(', ') || ""}
                  onChange={(e) => setEditedData(prev => prev ? {
                    ...prev, 
                    skills: {
                      ...prev.skills,
                      soft: e.target.value.split(',').map(s => s.trim()).filter(s => s)
                    }
                  } : null)}
                  placeholder="Leadership, Communication, Problem-solving (comma-separated)"
                  rows={3}
                  data-testid="textarea-edit-soft-skills"
                />
              </div>
            ) : (
              <div className="flex flex-wrap gap-2" data-testid="container-soft-skills">
                {currentData.skills.soft.map((skill, index) => (
                  <Badge key={index} variant="secondary" className="bg-purple-100 text-purple-800">
                    {skill}
                  </Badge>
                ))}
                {currentData.skills.soft.length === 0 && (
                  <span className="text-gray-500 text-sm">None listed</span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
