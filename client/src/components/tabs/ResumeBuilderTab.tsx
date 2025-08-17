import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Download, 
  Plus, 
  Trash2, 
  Edit3, 
  Save, 
  Eye, 
  FileText, 
  Briefcase, 
  GraduationCap, 
  Award,
  User,
  Mail,
  Phone,
  MapPin,
  Link as LinkIcon
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ResumeBuilderTabProps {
  resumeSnapshot?: any;
  userProfile?: any;
  coursesCompleted?: any[];
}

interface ResumeSection {
  id: string;
  type: 'experience' | 'education' | 'skills' | 'projects' | 'certifications';
  data: any;
}

export default function ResumeBuilderTab({ 
  resumeSnapshot, 
  userProfile, 
  coursesCompleted = [] 
}: ResumeBuilderTabProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isEditing, setIsEditing] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState('modern');
  const [resumeData, setResumeData] = useState({
    personalInfo: {
      name: resumeSnapshot?.personal_info?.name || userProfile?.name || '',
      email: resumeSnapshot?.personal_info?.email || userProfile?.email || '',
      phone: resumeSnapshot?.personal_info?.phone || '',
      location: resumeSnapshot?.personal_info?.location || '',
      linkedin: resumeSnapshot?.personal_info?.linkedin || '',
      website: resumeSnapshot?.personal_info?.website || '',
      summary: resumeSnapshot?.personal_info?.summary || ''
    },
    experience: resumeSnapshot?.experience || [],
    education: resumeSnapshot?.education || [],
    skills: resumeSnapshot?.skills || [],
    projects: resumeSnapshot?.projects || [],
    certifications: resumeSnapshot?.certifications || []
  });

  // Fetch resume drafts
  const { data: resumeDrafts, isLoading } = useQuery({
    queryKey: ['/api/resume-drafts'],
    enabled: !!userProfile
  });

  // Save draft mutation
  const saveDraft = useMutation({
    mutationFn: async (draftData: any) => {
      return apiRequest('/api/resume-drafts', 'POST', draftData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/resume-drafts'] });
      toast({
        title: "Draft Saved",
        description: "Your resume draft has been saved successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Save Failed",
        description: "Failed to save resume draft. Please try again.",
        variant: "destructive",
      });
    }
  });

  // Update draft mutation
  const updateDraft = useMutation({
    mutationFn: async ({ id, updates }: { id: string, updates: any }) => {
      return apiRequest(`/api/resume-drafts/${id}`, 'PATCH', updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/resume-drafts'] });
      toast({
        title: "Draft Updated",
        description: "Your resume draft has been updated successfully.",
      });
    }
  });

  // Auto-update resume with completed courses
  const updateWithCourses = () => {
    if (coursesCompleted.length === 0) return;

    const newSkills = coursesCompleted.flatMap(course => course.skills || []);
    const newCertifications = coursesCompleted
      .filter(course => course.certificate)
      .map(course => ({
        id: `cert-${course.id}`,
        name: course.title,
        issuer: course.provider,
        date: course.completedAt,
        url: course.certificateUrl
      }));

    setResumeData(prev => ({
      ...prev,
      skills: [...new Set([...prev.skills, ...newSkills])],
      certifications: [...prev.certifications, ...newCertifications]
    }));

    toast({
      title: "Resume Updated",
      description: `Added ${newSkills.length} skills and ${newCertifications.length} certifications from completed courses.`,
    });
  };

  const addSection = (type: ResumeSection['type']) => {
    const newItem = {
      id: `${type}-${Date.now()}`,
      ...getEmptySection(type)
    };

    setResumeData(prev => ({
      ...prev,
      [type]: [...prev[type], newItem]
    }));
  };

  const removeSection = (type: ResumeSection['type'], id: string) => {
    setResumeData(prev => ({
      ...prev,
      [type]: prev[type].filter((item: any) => item.id !== id)
    }));
  };

  const updateSection = (type: ResumeSection['type'], id: string, updates: any) => {
    setResumeData(prev => ({
      ...prev,
      [type]: prev[type].map((item: any) => 
        item.id === id ? { ...item, ...updates } : item
      )
    }));
  };

  const getEmptySection = (type: ResumeSection['type']) => {
    switch (type) {
      case 'experience':
        return {
          company: '',
          position: '',
          location: '',
          startDate: '',
          endDate: '',
          current: false,
          description: []
        };
      case 'education':
        return {
          institution: '',
          degree: '',
          field: '',
          location: '',
          startDate: '',
          endDate: '',
          gpa: ''
        };
      case 'projects':
        return {
          name: '',
          description: '',
          technologies: [],
          url: '',
          github: ''
        };
      case 'certifications':
        return {
          name: '',
          issuer: '',
          date: '',
          url: '',
          expiryDate: ''
        };
      default:
        return {};
    }
  };

  const handleSaveDraft = () => {
    const draftData = {
      title: `Resume Draft - ${new Date().toLocaleDateString()}`,
      template: selectedTemplate,
      content: resumeData,
      version: '1.0'
    };

    saveDraft.mutate(draftData);
  };

  const handleDownload = async (format: 'pdf' | 'docx') => {
    try {
      const response = await fetch('/api/resume-export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeData,
          template: selectedTemplate,
          format
        })
      });

      if (!response.ok) throw new Error('Export failed');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `resume.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "Download Complete",
        description: `Resume downloaded as ${format.toUpperCase()}`,
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "Failed to download resume. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6" data-testid="resume-builder-loading">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
          <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="resume-builder-tab">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Resume Builder</h2>
          <p className="text-gray-600 dark:text-gray-400">
            Build and customize your resume with skills from completed courses
          </p>
        </div>
        
        <div className="flex gap-2">
          {coursesCompleted.length > 0 && (
            <Button
              onClick={updateWithCourses}
              variant="outline"
              data-testid="button-update-with-courses"
            >
              <Award className="w-4 h-4 mr-2" />
              Add Course Skills ({coursesCompleted.length})
            </Button>
          )}
          
          <Button
            onClick={() => setIsEditing(!isEditing)}
            variant={isEditing ? "default" : "outline"}
            data-testid="button-toggle-edit"
          >
            <Edit3 className="w-4 h-4 mr-2" />
            {isEditing ? 'Preview' : 'Edit'}
          </Button>
          
          <Button onClick={handleSaveDraft} disabled={saveDraft.isPending} data-testid="button-save-draft">
            <Save className="w-4 h-4 mr-2" />
            Save Draft
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Editor Panel */}
        <div className="lg:col-span-2 space-y-6">
          <Tabs defaultValue="personal" className="space-y-6">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="personal">Personal</TabsTrigger>
              <TabsTrigger value="experience">Experience</TabsTrigger>
              <TabsTrigger value="education">Education</TabsTrigger>
              <TabsTrigger value="skills">Skills</TabsTrigger>
              <TabsTrigger value="projects">Projects</TabsTrigger>
            </TabsList>

            {/* Personal Information Tab */}
            <TabsContent value="personal" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="w-5 h-5" />
                    Personal Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name</Label>
                      <Input
                        id="name"
                        value={resumeData.personalInfo.name}
                        onChange={(e) => setResumeData(prev => ({
                          ...prev,
                          personalInfo: { ...prev.personalInfo, name: e.target.value }
                        }))}
                        disabled={!isEditing}
                        data-testid="input-name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={resumeData.personalInfo.email}
                        onChange={(e) => setResumeData(prev => ({
                          ...prev,
                          personalInfo: { ...prev.personalInfo, email: e.target.value }
                        }))}
                        disabled={!isEditing}
                        data-testid="input-email"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone</Label>
                      <Input
                        id="phone"
                        value={resumeData.personalInfo.phone}
                        onChange={(e) => setResumeData(prev => ({
                          ...prev,
                          personalInfo: { ...prev.personalInfo, phone: e.target.value }
                        }))}
                        disabled={!isEditing}
                        data-testid="input-phone"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="location">Location</Label>
                      <Input
                        id="location"
                        value={resumeData.personalInfo.location}
                        onChange={(e) => setResumeData(prev => ({
                          ...prev,
                          personalInfo: { ...prev.personalInfo, location: e.target.value }
                        }))}
                        disabled={!isEditing}
                        data-testid="input-location"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="summary">Professional Summary</Label>
                    <Textarea
                      id="summary"
                      value={resumeData.personalInfo.summary}
                      onChange={(e) => setResumeData(prev => ({
                        ...prev,
                        personalInfo: { ...prev.personalInfo, summary: e.target.value }
                      }))}
                      disabled={!isEditing}
                      rows={4}
                      data-testid="textarea-summary"
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Experience Tab */}
            <TabsContent value="experience" className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Work Experience</h3>
                {isEditing && (
                  <Button onClick={() => addSection('experience')} size="sm" data-testid="button-add-experience">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Experience
                  </Button>
                )}
              </div>

              {resumeData.experience.map((exp: any, index: number) => (
                <Card key={exp.id || index}>
                  <CardContent className="p-6">
                    {isEditing ? (
                      <div className="space-y-4">
                        <div className="flex justify-between items-start">
                          <div className="grid md:grid-cols-2 gap-4 flex-1">
                            <Input
                              placeholder="Company"
                              value={exp.company}
                              onChange={(e) => updateSection('experience', exp.id, { company: e.target.value })}
                              data-testid={`input-experience-company-${index}`}
                            />
                            <Input
                              placeholder="Position"
                              value={exp.position}
                              onChange={(e) => updateSection('experience', exp.id, { position: e.target.value })}
                              data-testid={`input-experience-position-${index}`}
                            />
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeSection('experience', exp.id)}
                            data-testid={`button-remove-experience-${index}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                        <Textarea
                          placeholder="Job description and achievements..."
                          value={Array.isArray(exp.description) ? exp.description.join('\n') : exp.description}
                          onChange={(e) => updateSection('experience', exp.id, { 
                            description: e.target.value.split('\n') 
                          })}
                          rows={3}
                          data-testid={`textarea-experience-description-${index}`}
                        />
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h4 className="font-semibold">{exp.position}</h4>
                            <p className="text-gray-600 dark:text-gray-400">{exp.company}</p>
                          </div>
                          <Badge variant="outline">
                            {exp.startDate} - {exp.current ? 'Present' : exp.endDate}
                          </Badge>
                        </div>
                        <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                          {(Array.isArray(exp.description) ? exp.description : [exp.description])
                            .filter(Boolean)
                            .map((desc: string, i: number) => (
                            <li key={i}>• {desc}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}

              {resumeData.experience.length === 0 && (
                <Card>
                  <CardContent className="text-center py-12">
                    <Briefcase className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                    <p className="text-gray-500">No work experience added yet</p>
                    {isEditing && (
                      <Button onClick={() => addSection('experience')} className="mt-4" data-testid="button-add-first-experience">
                        Add Your First Experience
                      </Button>
                    )}
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Skills Tab */}
            <TabsContent value="skills" className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Skills</h3>
                {coursesCompleted.length > 0 && (
                  <Badge variant="secondary">
                    {coursesCompleted.length} course skills available
                  </Badge>
                )}
              </div>

              <Card>
                <CardContent className="p-6">
                  {isEditing ? (
                    <div className="space-y-4">
                      <Textarea
                        placeholder="Enter skills separated by commas (e.g., JavaScript, React, Python, Data Analysis)"
                        value={Array.isArray(resumeData.skills) ? resumeData.skills.join(', ') : resumeData.skills}
                        onChange={(e) => setResumeData(prev => ({
                          ...prev,
                          skills: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                        }))}
                        rows={4}
                        data-testid="textarea-skills"
                      />
                      <p className="text-sm text-gray-500">
                        Skills from completed courses will be automatically added
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {(Array.isArray(resumeData.skills) ? resumeData.skills : []).map((skill: string, index: number) => (
                        <Badge key={index} variant="secondary">
                          {skill}
                        </Badge>
                      ))}
                      {(!resumeData.skills || resumeData.skills.length === 0) && (
                        <p className="text-gray-500">No skills added yet</p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Education Tab */}
            <TabsContent value="education" className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Education</h3>
                {isEditing && (
                  <Button onClick={() => addSection('education')} size="sm" data-testid="button-add-education">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Education
                  </Button>
                )}
              </div>

              {resumeData.education.map((edu: any, index: number) => (
                <Card key={edu.id || index}>
                  <CardContent className="p-6">
                    {isEditing ? (
                      <div className="space-y-4">
                        <div className="flex justify-between items-start">
                          <div className="grid md:grid-cols-2 gap-4 flex-1">
                            <Input
                              placeholder="Institution"
                              value={edu.institution}
                              onChange={(e) => updateSection('education', edu.id, { institution: e.target.value })}
                              data-testid={`input-education-institution-${index}`}
                            />
                            <Input
                              placeholder="Degree"
                              value={edu.degree}
                              onChange={(e) => updateSection('education', edu.id, { degree: e.target.value })}
                              data-testid={`input-education-degree-${index}`}
                            />
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeSection('education', edu.id)}
                            data-testid={`button-remove-education-${index}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <h4 className="font-semibold">{edu.degree}</h4>
                        <p className="text-gray-600 dark:text-gray-400">{edu.institution}</p>
                        {edu.gpa && (
                          <p className="text-sm text-gray-500">GPA: {edu.gpa}</p>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}

              {resumeData.education.length === 0 && (
                <Card>
                  <CardContent className="text-center py-12">
                    <GraduationCap className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                    <p className="text-gray-500">No education added yet</p>
                    {isEditing && (
                      <Button onClick={() => addSection('education')} className="mt-4" data-testid="button-add-first-education">
                        Add Education
                      </Button>
                    )}
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Projects Tab */}
            <TabsContent value="projects" className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Projects</h3>
                {isEditing && (
                  <Button onClick={() => addSection('projects')} size="sm" data-testid="button-add-project">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Project
                  </Button>
                )}
              </div>

              {resumeData.projects.map((project: any, index: number) => (
                <Card key={project.id || index}>
                  <CardContent className="p-6">
                    {isEditing ? (
                      <div className="space-y-4">
                        <div className="flex justify-between items-start">
                          <Input
                            placeholder="Project Name"
                            value={project.name}
                            onChange={(e) => updateSection('projects', project.id, { name: e.target.value })}
                            className="flex-1 mr-4"
                            data-testid={`input-project-name-${index}`}
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeSection('projects', project.id)}
                            data-testid={`button-remove-project-${index}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                        <Textarea
                          placeholder="Project description..."
                          value={project.description}
                          onChange={(e) => updateSection('projects', project.id, { description: e.target.value })}
                          rows={3}
                          data-testid={`textarea-project-description-${index}`}
                        />
                      </div>
                    ) : (
                      <div>
                        <h4 className="font-semibold">{project.name}</h4>
                        <p className="text-gray-600 dark:text-gray-400 mt-1">{project.description}</p>
                        {project.technologies && project.technologies.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {project.technologies.map((tech: string, i: number) => (
                              <Badge key={i} variant="outline" className="text-xs">
                                {tech}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </TabsContent>
          </Tabs>
        </div>

        {/* Preview/Actions Panel */}
        <div className="space-y-6">
          {/* Template Selection */}
          <Card>
            <CardHeader>
              <CardTitle>Template</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-2">
                {['modern', 'classic', 'minimal', 'creative'].map((template) => (
                  <Button
                    key={template}
                    variant={selectedTemplate === template ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedTemplate(template)}
                    data-testid={`button-template-${template}`}
                  >
                    {template.charAt(0).toUpperCase() + template.slice(1)}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Download Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Download Resume</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                onClick={() => handleDownload('pdf')}
                className="w-full"
                data-testid="button-download-pdf"
              >
                <Download className="w-4 h-4 mr-2" />
                Download as PDF
              </Button>
              <Button
                onClick={() => handleDownload('docx')}
                variant="outline"
                className="w-full"
                data-testid="button-download-docx"
              >
                <FileText className="w-4 h-4 mr-2" />
                Download as DOCX
              </Button>
            </CardContent>
          </Card>

          {/* Saved Drafts */}
          <Card>
            <CardHeader>
              <CardTitle>Saved Drafts</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-32">
                {resumeDrafts && resumeDrafts.length > 0 ? (
                  <div className="space-y-2">
                    {resumeDrafts.map((draft: any) => (
                      <div key={draft.id} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded">
                        <div>
                          <p className="text-sm font-medium">{draft.title}</p>
                          <p className="text-xs text-gray-500">
                            {new Date(draft.updatedAt).toLocaleDateString()}
                          </p>
                        </div>
                        <Button size="sm" variant="ghost" data-testid={`button-load-draft-${draft.id}`}>
                          <Eye className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 text-center py-4">No saved drafts</p>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}