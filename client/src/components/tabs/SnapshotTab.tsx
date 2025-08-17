import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { User, Mail, Phone, ExternalLink, Calendar, MapPin, Award, Edit3 } from "lucide-react";
import { useState } from "react";
import type { UseResumeAnalyzerReturn } from "@/hooks/use-resume-analyzer";
import EditableSnapshot from "@/components/EditableSnapshot";

interface SnapshotTabProps {
  analyzer: UseResumeAnalyzerReturn;
}

export default function SnapshotTab({ analyzer }: SnapshotTabProps) {
  const { snapshot, analysis, resumeId } = analyzer;
  const [showEditMode, setShowEditMode] = useState(false);

  if (!snapshot) {
    return (
      <div className="text-center py-12" data-testid="snapshot-empty-state">
        <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
          <User className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
          Upload Your Resume
        </h3>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Get started by uploading your resume to see a structured snapshot
        </p>
        <div className="w-16 h-1 bg-gray-200 dark:bg-gray-700 mx-auto rounded-full">
          <div className="w-4 h-1 bg-primary rounded-full"></div>
        </div>
      </div>
    );
  }

  // Show editable snapshot if in edit mode
  if (showEditMode && resumeId) {
    return (
      <EditableSnapshot 
        resumeId={resumeId}
        snapshot={snapshot}
        onSnapshotUpdate={(newSnapshot) => {
          // Update analyzer state when snapshot changes
          analyzer.updateSnapshot?.(newSnapshot);
        }}
      />
    );
  }

  const atsScore = analysis?.ats_score || analysis?.quality_score || 0;
  const currentRole = snapshot.experience?.[0]?.role || "Professional";
  const currentCompany = snapshot.experience?.[0]?.org || "";
  const experienceYears = snapshot.experience?.length || 0;
  const skillsCount = (snapshot.skills?.technical?.length || 0) + 
                     (snapshot.skills?.tools?.length || 0) + 
                     (snapshot.skills?.soft?.length || 0);

  return (
    <div className="space-y-6" data-testid="snapshot-tab">
      {/* Edit Button */}
      <div className="flex justify-end">
        <Button
          onClick={() => setShowEditMode(true)}
          variant="outline"
          data-testid="button-edit-snapshot"
        >
          <Edit3 className="w-4 h-4 mr-2" />
          Edit Resume Data
        </Button>
      </div>

      {/* Header Section */}
      <div className="grid md:grid-cols-3 gap-6">
        {/* ATS Score */}
        <div className="col-span-1 flex items-center justify-center">
          <Card className="w-full">
            <CardContent className="p-6 text-center">
              <div className="relative w-20 h-20 mx-auto mb-3">
                <Progress 
                  value={atsScore} 
                  className="w-20 h-20 rounded-full transform -rotate-90"
                  data-testid="ats-score-progress"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900 dark:text-gray-100" data-testid="ats-score-value">
                      {Math.round(atsScore)}
                    </div>
                  </div>
                </div>
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">ATS Score</div>
              <Badge 
                variant={atsScore >= 80 ? "default" : atsScore >= 60 ? "secondary" : "destructive"}
                className="mt-2"
                data-testid="ats-score-badge"
              >
                {atsScore >= 80 ? "Excellent" : atsScore >= 60 ? "Good" : "Needs Work"}
              </Badge>
            </CardContent>
          </Card>
        </div>

        {/* Profile Summary */}
        <div className="col-span-2">
          <Card>
            <CardContent className="p-6">
              <div className="space-y-4">
                <div>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100" data-testid="snapshot-name">
                    {snapshot.name}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400" data-testid="snapshot-current-role">
                    {currentRole}{currentCompany && ` at ${currentCompany}`}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline" className="flex items-center gap-1" data-testid="experience-badge">
                    <Calendar className="w-3 h-3" />
                    {experienceYears} {experienceYears === 1 ? 'year' : 'years'} experience
                  </Badge>
                  <Badge variant="outline" className="flex items-center gap-1" data-testid="skills-badge">
                    <Award className="w-3 h-3" />
                    {skillsCount} skills listed
                  </Badge>
                  {snapshot.education?.length > 0 && (
                    <Badge variant="outline" className="flex items-center gap-1" data-testid="education-badge">
                      <MapPin className="w-3 h-3" />
                      {snapshot.education[0].degree}
                    </Badge>
                  )}
                </div>

                <div className="flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400">
                  {snapshot.email && (
                    <div className="flex items-center gap-1" data-testid="contact-email">
                      <Mail className="w-4 h-4" />
                      {snapshot.email}
                    </div>
                  )}
                  {snapshot.phone && (
                    <div className="flex items-center gap-1" data-testid="contact-phone">
                      <Phone className="w-4 h-4" />
                      {snapshot.phone}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Detailed Sections */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Experience */}
        {snapshot.experience && snapshot.experience.length > 0 && (
          <Card>
            <CardContent className="p-6">
              <h4 className="font-semibold mb-3 text-gray-900 dark:text-gray-100" data-testid="experience-heading">
                Recent Experience
              </h4>
              <div className="space-y-3">
                {snapshot.experience.slice(0, 3).map((exp, i) => (
                  <div key={i} className="border-l-2 border-blue-200 dark:border-blue-800 pl-3" data-testid={`experience-${i}`}>
                    <h5 className="font-medium text-gray-900 dark:text-gray-100">{exp.role}</h5>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{exp.org}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-500">{exp.duration}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Skills Overview */}
        <Card>
          <CardContent className="p-6">
            <h4 className="font-semibold mb-3 text-gray-900 dark:text-gray-100" data-testid="skills-heading">
              Skills Overview
            </h4>
            <div className="space-y-3">
              {snapshot.skills?.technical && snapshot.skills.technical.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Technical</p>
                  <div className="flex flex-wrap gap-1" data-testid="technical-skills">
                    {snapshot.skills.technical.slice(0, 6).map((skill, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">
                        {skill}
                      </Badge>
                    ))}
                    {snapshot.skills.technical.length > 6 && (
                      <Badge variant="outline" className="text-xs">
                        +{snapshot.skills.technical.length - 6} more
                      </Badge>
                    )}
                  </div>
                </div>
              )}

              {snapshot.skills?.tools && snapshot.skills.tools.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tools</p>
                  <div className="flex flex-wrap gap-1" data-testid="tools-skills">
                    {snapshot.skills.tools.slice(0, 6).map((tool, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">
                        {tool}
                      </Badge>
                    ))}
                    {snapshot.skills.tools.length > 6 && (
                      <Badge variant="outline" className="text-xs">
                        +{snapshot.skills.tools.length - 6} more
                      </Badge>
                    )}
                  </div>
                </div>
              )}

              {snapshot.skills?.soft && snapshot.skills.soft.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Soft Skills</p>
                  <div className="flex flex-wrap gap-1" data-testid="soft-skills">
                    {snapshot.skills.soft.slice(0, 4).map((skill, i) => (
                      <Badge key={i} variant="outline" className="text-xs">
                        {skill}
                      </Badge>
                    ))}
                    {snapshot.skills.soft.length > 4 && (
                      <Badge variant="outline" className="text-xs">
                        +{snapshot.skills.soft.length - 4} more
                      </Badge>
                    )}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Education */}
        {snapshot.education && snapshot.education.length > 0 && (
          <Card>
            <CardContent className="p-6">
              <h4 className="font-semibold mb-3 text-gray-900 dark:text-gray-100" data-testid="education-heading">
                Education
              </h4>
              <div className="space-y-3">
                {snapshot.education.map((edu, i) => (
                  <div key={i} className="border-l-2 border-green-200 dark:border-green-800 pl-3" data-testid={`education-${i}`}>
                    <h5 className="font-medium text-gray-900 dark:text-gray-100">{edu.degree}</h5>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{edu.institute}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-500">{edu.years}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Links */}
        {snapshot.links && snapshot.links.length > 0 && (
          <Card>
            <CardContent className="p-6">
              <h4 className="font-semibold mb-3 text-gray-900 dark:text-gray-100" data-testid="links-heading">
                Links & Portfolio
              </h4>
              <div className="space-y-2">
                {snapshot.links.map((link, i) => (
                  <div key={i} className="flex items-center gap-2" data-testid={`link-${i}`}>
                    <ExternalLink className="w-4 h-4 text-gray-400" />
                    <a 
                      href={link} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-sm text-blue-600 dark:text-blue-400 hover:underline truncate"
                    >
                      {link}
                    </a>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Warnings */}
      {snapshot.warnings && snapshot.warnings.length > 0 && (
        <Card className="border-amber-200 dark:border-amber-800">
          <CardContent className="p-6">
            <h4 className="font-semibold mb-3 text-amber-900 dark:text-amber-100" data-testid="warnings-heading">
              ⚠️ Parsing Warnings
            </h4>
            <ul className="list-disc list-inside space-y-1 text-sm text-amber-700 dark:text-amber-300">
              {snapshot.warnings.map((warning, i) => (
                <li key={i} data-testid={`warning-${i}`}>{warning}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}