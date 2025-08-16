import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { UseResumeAnalyzerReturn } from "@/hooks/use-resume-analyzer";

interface SnapshotTabProps {
  analyzer: UseResumeAnalyzerReturn;
}

export default function SnapshotTab({ analyzer }: SnapshotTabProps) {
  const { snapshot, isUploading } = analyzer;

  if (isUploading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!snapshot) {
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
      {/* Contact Info */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-contact-info">Contact Information</h3>
        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <span className="text-sm font-medium text-gray-500">Name:</span>
                <p className="text-gray-900" data-testid="text-name">{snapshot.name}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Email:</span>
                <p className="text-gray-900" data-testid="text-email">{snapshot.email || "Not provided"}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Phone:</span>
                <p className="text-gray-900" data-testid="text-phone">{snapshot.phone || "Not provided"}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Links:</span>
                <div className="flex flex-wrap gap-2" data-testid="container-links">
                  {snapshot.links.map((link, index) => (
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
                  {snapshot.links.length === 0 && (
                    <span className="text-gray-500 text-sm">None provided</span>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Warnings */}
      {snapshot.warnings.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-warnings">Warnings</h3>
          <Card className="border-orange-200 bg-orange-50">
            <CardContent className="p-4">
              <div className="space-y-2">
                {snapshot.warnings.map((warning, index) => (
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
        {snapshot.education.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full bg-white rounded-lg border border-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Degree</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Institution</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Years</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.education.map((edu, index) => (
                  <tr key={index} className="border-t border-gray-200" data-testid={`education-row-${index}`}>
                    <td className="px-4 py-3 text-sm text-gray-900">{edu.degree}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{edu.institute}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{edu.years}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Card>
            <CardContent className="p-4 text-center text-gray-500">
              No education information found
            </CardContent>
          </Card>
        )}
      </div>

      {/* Experience */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-experience">Experience</h3>
        {snapshot.experience.length > 0 ? (
          <div className="space-y-6">
            {snapshot.experience.map((exp, index) => (
              <Card key={index} data-testid={`experience-card-${index}`}>
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h4 className="font-semibold text-gray-900">{exp.role}</h4>
                      <p className="text-gray-600">{exp.org}</p>
                    </div>
                    <span className="text-sm text-gray-500">{exp.duration}</span>
                  </div>
                  <ul className="space-y-1 text-sm text-gray-700">
                    {exp.bullets.map((bullet, bulletIndex) => (
                      <li key={bulletIndex}>• {bullet}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="p-4 text-center text-gray-500">
              No work experience found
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
            <div className="flex flex-wrap gap-2" data-testid="container-technical-skills">
              {snapshot.skills.technical.map((skill, index) => (
                <Badge key={index} variant="secondary" className="bg-blue-100 text-blue-800">
                  {skill}
                </Badge>
              ))}
              {snapshot.skills.technical.length === 0 && (
                <span className="text-gray-500 text-sm">None listed</span>
              )}
            </div>
          </div>
          
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Tools</h4>
            <div className="flex flex-wrap gap-2" data-testid="container-tools">
              {snapshot.skills.tools.map((tool, index) => (
                <Badge key={index} variant="secondary" className="bg-green-100 text-green-800">
                  {tool}
                </Badge>
              ))}
              {snapshot.skills.tools.length === 0 && (
                <span className="text-gray-500 text-sm">None listed</span>
              )}
            </div>
          </div>
          
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Soft Skills</h4>
            <div className="flex flex-wrap gap-2" data-testid="container-soft-skills">
              {snapshot.skills.soft.map((skill, index) => (
                <Badge key={index} variant="secondary" className="bg-purple-100 text-purple-800">
                  {skill}
                </Badge>
              ))}
              {snapshot.skills.soft.length === 0 && (
                <span className="text-gray-500 text-sm">None listed</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
